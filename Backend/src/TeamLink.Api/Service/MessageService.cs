using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public sealed class MessageService : IMessageService
{
    private const int PageSize = 50;
    private const int MaxSearchResults = 50;

    private readonly IMessageRepository _repository;

    public MessageService(IMessageRepository repository)
    {
        _repository = repository;
    }

    public async Task<MessageResponse> SendAsync(Guid userId, Guid conversationId, MessageRequest request, CancellationToken ct)
    {
        await RequireParticipantAsync(conversationId, userId, ct);

        var content = request.Content.Trim();
        var now = DateTime.UtcNow;

        var message = new Message
        {
            ConversationId = conversationId,
            SenderId = userId,
            Type = MessageType.TEXT,
            Content = content,
            CreatedAt = now
        };
        _repository.AddMessage(message);

        var conversation = await _repository.GetConversationAsync(conversationId, ct);
        if (conversation is not null && (conversation.LastMessageAt is null || conversation.LastMessageAt < now))
            conversation.LastMessageAt = now;

        await _repository.SaveAsync(ct);

        // TODO(events): publish MessageSent to all active participants, then notifications/realtime pick it up.
        // TODO(files): link attachment ids to the message here once the Attachment model supports unlinked uploads.
        return new MessageResponse(message);
    }

    public async Task<MessagePageResponse> GetHistoryAsync(Guid userId, Guid conversationId, DateTime? before, Guid? beforeId, int? limit, CancellationToken ct)
    {
        var participant = await RequireParticipantAsync(conversationId, userId, ct);
        var take = Math.Clamp(limit ?? PageSize, 1, PageSize);

        var rows = await _repository.GetHistoryAsync(conversationId, participant.JoinedAt, before, beforeId, take + 1, ct);
        var hasMore = rows.Count > take;
        var page = rows.Take(take).ToList();

        var last = hasMore ? page[^1] : null;
        return new MessagePageResponse(
            page.Select(m => new MessageResponse(m)).ToList(),
            last?.CreatedAt,
            last?.Id);
    }

    public async Task<IReadOnlyList<MessageResponse>> SearchAsync(Guid userId, Guid conversationId, string query, CancellationToken ct)
    {
        var participant = await RequireParticipantAsync(conversationId, userId, ct);

        var rows = await _repository.SearchAsync(conversationId, participant.JoinedAt, query.Trim(), MaxSearchResults, ct);
        return rows.Select(m => new MessageResponse(m)).ToList();
    }

    public async Task<IReadOnlyList<MessageResponse>> GetPinnedAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        var participant = await RequireParticipantAsync(conversationId, userId, ct);
        var rows = await _repository.GetPinnedAsync(conversationId, participant.JoinedAt, ct);
        return rows.Select(m => new MessageResponse(m)).ToList();
    }

    public async Task<MessageResponse> EditAsync(Guid userId, Guid conversationId, Guid messageId, MessageRequest request, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await LoadVisibleMessageAsync(userId, conversationId, messageId, ct);

        if (message.SenderId != userId)
            throw ApiException.Forbidden(ErrorCodes.Forbidden, "Only the sender can edit this message.");
        if (message.IsDeleted)
            throw ApiException.BadRequest(ErrorCodes.MessageDeleted, "Deleted messages cannot be edited.");

        message.Content = request.Content.Trim();
        message.EditedAt = DateTime.UtcNow;
        await _repository.SaveAsync(ct);
        await transaction.CommitAsync(ct);

        // TODO(events): publish MessageEdited.
        return new MessageResponse(message);
    }

    public async Task DeleteAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await LoadVisibleMessageAsync(userId, conversationId, messageId, ct);

        if (message.SenderId != userId)
            throw ApiException.Forbidden(ErrorCodes.Forbidden, "Only the sender can delete this message.");
        if (message.IsDeleted)
            return;

        message.IsDeleted = true;
        message.DeletedAt = DateTime.UtcNow;
        message.Content = null;

        if (message.PinnedMessage is not null)
            _repository.RemovePin(message.PinnedMessage);

        _repository.RemoveAttachments(message.Attachments.ToList());
        await _repository.SaveAsync(ct);
        await transaction.CommitAsync(ct);

        // TODO(files): remove the stored files from object storage (NFR-17) through FileService.
        // TODO(events): publish MessageDeleted (and PinChanged if it was pinned).
    }

    public async Task<MessageResponse> SetReactionAsync(Guid userId, Guid conversationId, Guid messageId, ReactionType reactionType, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await LoadVisibleMessageAsync(userId, conversationId, messageId, ct);
        EnsureNotDeleted(message);

        var existing = message.Reactions.FirstOrDefault(r => r.UserId == userId);
        if (existing is null)
        {
            _repository.AddReaction(new Reaction
            {
                MessageId = message.Id,
                UserId = userId,
                ReactionType = reactionType,
                CreatedAt = DateTime.UtcNow
            });
        }
        else if (existing.ReactionType != reactionType)
        {
            existing.ReactionType = reactionType;
        }

        await SaveHandlingRaceAsync(ct);
        await transaction.CommitAsync(ct);

        // TODO(events): publish ReactionChanged.
        return new MessageResponse(message);
    }

    public async Task<MessageResponse> RemoveReactionAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await LoadVisibleMessageAsync(userId, conversationId, messageId, ct);

        var existing = message.Reactions.FirstOrDefault(r => r.UserId == userId);
        if (existing is not null)
        {
            _repository.RemoveReaction(existing);
            await _repository.SaveAsync(ct);
            await transaction.CommitAsync(ct);
            // TODO(events): publish ReactionChanged.
        }

        return new MessageResponse(message);
    }

    public async Task<MessageResponse> PinAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await LoadVisibleMessageAsync(userId, conversationId, messageId, ct);
        EnsureNotDeleted(message);

        if (message.PinnedMessage is null)
        {
            var pin = new PinnedMessage
            {
                ConversationId = message.ConversationId,
                MessageId = message.Id,
                PinnedById = userId,
                PinnedAt = DateTime.UtcNow
            };

            _repository.AddPin(pin);
            message.PinnedMessage = pin;

            await SaveHandlingRaceAsync(ct);
            await transaction.CommitAsync(ct);
            // TODO(events): publish PinChanged.
        }

        return new MessageResponse(message);
    }

    public async Task<MessageResponse> UnpinAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await LoadVisibleMessageAsync(userId, conversationId, messageId, ct);

        if (message.PinnedMessage is not null)
        {
            _repository.RemovePin(message.PinnedMessage);
            await _repository.SaveAsync(ct);
            await transaction.CommitAsync(ct);
            // TODO(events): publish PinChanged.
        }

        return new MessageResponse(message);
    }


    private async Task<ConversationParticipant> RequireParticipantAsync(Guid conversationId, Guid userId, CancellationToken ct)
    {
        // TODO: replace with IConversationService once the conversations module exists (modules should talk through services, not repositories).
        var participant = await _repository.GetActiveParticipantAsync(conversationId, userId, ct);
        return participant ?? throw ApiException.Forbidden(ErrorCodes.Forbidden, "You are not a participant of this conversation.");
    }


    // Locks the message row (FOR UPDATE), so it must be called inside a transaction.
    private async Task<Message> LoadVisibleMessageAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var message = await _repository.GetMessageForUpdateAsync(messageId, ct) ?? throw MessageNotFound();

        // The message must belong to the conversation from the URL.
        if (message.ConversationId != conversationId)
            throw MessageNotFound();

        var participant = await _repository.GetActiveParticipantAsync(message.ConversationId, userId, ct);
        if (participant is null || message.CreatedAt < participant.JoinedAt)
            throw MessageNotFound();

        return message;
    }

    private async Task SaveHandlingRaceAsync(CancellationToken ct)
    {
        try
        {
            await _repository.SaveAsync(ct);
        }
        catch (DuplicateEntityException)
        {
            throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "The message was changed by another request. Please try again.");
        }
    }

    private static void EnsureNotDeleted(Message message)
    {
        if (message.IsDeleted)
            throw ApiException.BadRequest(ErrorCodes.MessageDeleted, "This message was deleted.");
    }

    private static ApiException MessageNotFound() =>
        ApiException.NotFound(ErrorCodes.MessageNotFound, "Message not found.");
}