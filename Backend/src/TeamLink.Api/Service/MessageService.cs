using TeamLink.Api.EventBus;
using TeamLink.Api.EventBus.Events.Messages;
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
    private readonly IConversationService _conversationService;
    private readonly IEventBus _eventBus;

    public MessageService(
        IMessageRepository repository,
        IConversationService conversationService,
        IEventBus eventBus)
    {
        _repository = repository;
        _conversationService = conversationService;
        _eventBus = eventBus;
    }

    public async Task<MessageResponse> SendAsync(Guid userId, Guid conversationId, MessageRequest request, CancellationToken ct)
    {
        _ = await _conversationService.GetActiveParticipantJoinedAtAsync(userId, conversationId, ct);
        var recipientIds = await GetActiveRecipientIdsAsync(userId, conversationId, ct);

        var content = request.Content.Trim();
        var now = DateTime.UtcNow;

        await using var transaction = await _repository.BeginTransactionAsync(ct);

        var message = new Message
        {
            ConversationId = conversationId,
            SenderId = userId,
            Type = MessageType.TEXT,
            Content = content,
            CreatedAt = now
        };
        _repository.AddMessage(message);
        await _repository.SaveAsync(ct);

        await _repository.UpdateLastMessageAtAsync(conversationId, now, ct);
        await transaction.CommitAsync(ct);

        var response = new MessageResponse(message);
        await _eventBus.PublishAsync(new MessageSentEvent(userId, conversationId, recipientIds, response), ct);
        // TODO(files): link attachment ids to the message here once the Attachment model supports unlinked uploads.
        return response;
    }

    public async Task<MessagePageResponse> GetHistoryAsync(Guid userId, Guid conversationId, DateTime? before, Guid? beforeId, int? limit, CancellationToken ct)
    {
        var joinedAt = await _conversationService.GetActiveParticipantJoinedAtAsync(userId, conversationId, ct);
        var take = Math.Clamp(limit ?? PageSize, 1, PageSize);

        var rows = await _repository.GetHistoryAsync(conversationId, joinedAt, before, beforeId, take + 1, ct);
        var hasMore = rows.Count > take;
        var page = rows.Take(take).ToList();

        var last = hasMore ? page[^1] : null;
        return new MessagePageResponse(
            page.Select(m => new MessageResponse(m)).ToList(),
            last?.CreatedAt,
            last?.Id);
    }

    public async Task<IEnumerable<ShortMessageResponse>> SearchAsync(Guid userId, Guid conversationId, string query, CancellationToken ct)
    {
        var joinedAt = await _conversationService.GetActiveParticipantJoinedAtAsync(userId, conversationId, ct);

        var rows = await _repository.SearchAsync(conversationId, joinedAt, query.Trim(), MaxSearchResults, ct);
        return rows.Select(m => new ShortMessageResponse(m));
    }

    public async Task<IEnumerable<ShortMessageResponse>> GetPinnedAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        var joinedAt = await _conversationService.GetActiveParticipantJoinedAtAsync(userId, conversationId, ct);
        var rows = await _repository.GetPinnedAsync(conversationId, joinedAt, ct);
        return rows.Select(p => new ShortMessageResponse(p.Message, isPinned: true));
    }

    public async Task<MessageResponse> EditAsync(Guid userId, Guid conversationId, Guid messageId, MessageRequest request, CancellationToken ct)
    {
        var message = await _repository.GetVisibleMessageAsync(userId, conversationId, messageId, ct) ?? throw MessageNotFound();

        if (message.SenderId != userId)
            throw ApiException.Forbidden(ErrorCodes.Forbidden, "Only the sender can edit this message.");
        if (message.IsDeleted)
            throw MessageDeleted();

        var content = request.Content.Trim();
        var editedAt = DateTime.UtcNow;
        var recipientIds = await GetActiveRecipientIdsAsync(userId, conversationId, ct);
        if (await _repository.TryEditMessageAsync(message.Id, content, editedAt, ct) == 0)
            throw MessageDeleted();

        message.Content = content;
        message.EditedAt = editedAt;

        await _eventBus.PublishAsync(new MessageEditedEvent(userId, conversationId, recipientIds, message.Id, content, editedAt), ct);
        return new MessageResponse(message);
    }

    public async Task DeleteAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await _repository.GetVisibleMessageAsync(userId, conversationId, messageId, ct) ?? throw MessageNotFound();

        if (message.SenderId != userId)
            throw ApiException.Forbidden(ErrorCodes.Forbidden, "Only the sender can delete this message.");

        if (message.IsDeleted)
        {
            await transaction.CommitAsync(ct);
            return;
        }

        var recipientIds = await GetActiveRecipientIdsAsync(userId, conversationId, ct);
        var wasPinned = message.PinnedMessage is not null;

        if (await _repository.TryDeleteMessageAsync(message.Id, DateTime.UtcNow, ct) == 0)
        {
            await transaction.CommitAsync(ct);
            return;
        }

        if (message.PinnedMessage is not null)
            _repository.RemovePin(message.PinnedMessage);

        _repository.RemoveAttachments(message.Attachments.ToList());
        await _repository.SaveAsync(ct);
        await transaction.CommitAsync(ct);

        await _eventBus.PublishAsync(new MessageDeletedEvent(userId, conversationId, recipientIds, message.Id), ct);
        if (wasPinned)
        {
            await _eventBus.PublishAsync(new PinChangedEvent(userId, conversationId, recipientIds, message.Id, false), ct);
        }

        // TODO(files): remove the stored files from object storage (NFR-17) through FileService.
    }

    public async Task<MessageResponse> SetReactionAsync(Guid userId, Guid conversationId, Guid messageId, ReactionType reactionType, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await _repository.GetVisibleMessageAsync(userId, conversationId, messageId, ct) ?? throw MessageNotFound();
        if (message.IsDeleted)
            throw MessageDeleted();
        if (await _repository.TryUpdateIfNotDeletedAsync(message.Id, ct) == 0)
            throw MessageDeleted();

        var existing = message.Reactions.FirstOrDefault(r => r.UserId == userId);
        var changed = existing is null || existing.ReactionType != reactionType;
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

        try
        {
            await _repository.SaveAsync(ct);
        }
        catch (DuplicateEntityException)
        {
            throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "The message was changed by another request. Please try again.");
        }

        var recipientIds = changed
            ? await GetActiveRecipientIdsAsync(userId, conversationId, ct)
            : Array.Empty<Guid>();
        await transaction.CommitAsync(ct);

        if (changed)
        {
            await _eventBus.PublishAsync(new ReactionChangedEvent(userId, conversationId, recipientIds, message.Id, reactionType), ct);
        }
        return new MessageResponse(message);
    }

    public async Task<MessageResponse> RemoveReactionAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var message = await _repository.GetVisibleMessageAsync(userId, conversationId, messageId, ct) ?? throw MessageNotFound();

        var existing = message.Reactions.FirstOrDefault(r => r.UserId == userId);
        if (existing is not null)
        {
            var recipientIds = await GetActiveRecipientIdsAsync(userId, conversationId, ct);
            _repository.RemoveReaction(existing);
            await _repository.SaveAsync(ct);
            await _eventBus.PublishAsync(new ReactionChangedEvent(userId, conversationId, recipientIds, message.Id, null), ct);
        }

        return new MessageResponse(message);
    }

    public async Task<MessageResponse> PinAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        var message = await _repository.GetVisibleMessageAsync(userId, conversationId, messageId, ct) ?? throw MessageNotFound();
        if (message.IsDeleted)
            throw MessageDeleted();
        if (await _repository.TryUpdateIfNotDeletedAsync(message.Id, ct) == 0)
            throw MessageDeleted();

        if (message.PinnedMessage is null)
        {
            var recipientIds = await GetActiveRecipientIdsAsync(userId, conversationId, ct);
            var pin = new PinnedMessage
            {
                ConversationId = message.ConversationId,
                MessageId = message.Id,
                PinnedById = userId,
                PinnedAt = DateTime.UtcNow
            };

            _repository.AddPin(pin);
            message.PinnedMessage = pin;

            try
            {
                await _repository.SaveAsync(ct);
            }
            catch (DuplicateEntityException)
            {
                throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "The message was changed by another request. Please try again.");
            }
            await transaction.CommitAsync(ct);
            await _eventBus.PublishAsync(new PinChangedEvent(userId, conversationId, recipientIds, message.Id, true), ct);
        }

        return new MessageResponse(message);
    }

    public async Task<MessageResponse> UnpinAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var message = await _repository.GetVisibleMessageAsync(userId, conversationId, messageId, ct) ?? throw MessageNotFound();

        if (message.PinnedMessage is not null)
        {
            var recipientIds = await GetActiveRecipientIdsAsync(userId, conversationId, ct);
            _repository.RemovePin(message.PinnedMessage);
            await _repository.SaveAsync(ct);
            await _eventBus.PublishAsync(new PinChangedEvent(userId, conversationId, recipientIds, message.Id, false), ct);
        }

        return new MessageResponse(message);
    }

    private async Task<Guid[]> GetActiveRecipientIdsAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        var participants = await _conversationService.GetParticipantsAsync(userId, conversationId, ct);
        return participants.Select(participant => participant.UserId).ToArray();
    }

    private static ApiException MessageDeleted() =>
        ApiException.BadRequest(ErrorCodes.MessageDeleted, "This message was deleted.");

    private static ApiException MessageNotFound() =>
        ApiException.NotFound(ErrorCodes.MessageNotFound, "Message not found.");
}