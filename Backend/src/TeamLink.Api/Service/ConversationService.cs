using TeamLink.Api.EventBus;
using TeamLink.Api.EventBus.Events.Conversations;
using TeamLink.Api.EventBus.Events.Messages;
using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Internal;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public sealed class ConversationService : IConversationService
{
    private const string DeletedMessagePlaceholder = "This message was deleted";
    private readonly IConversationRepository _repository;
    private readonly IUserService _userService;
    private readonly IEventBus _eventBus;

    public ConversationService(IConversationRepository repository, IUserService userService, IEventBus eventBus)
    {
        _repository = repository;
        _userService = userService;
        _eventBus = eventBus;
    }

    public async Task<IEnumerable<ConversationResponse>> GetListAsync(Guid userId, CancellationToken ct)
    {
        var conversations = await _repository.GetListAsync(userId, ct);
        var privateUserIds = conversations
            .Where(c => c.PrivateUserId.HasValue)
            .Select(c => c.PrivateUserId!.Value)
            .Distinct()
            .ToArray();
        var users = privateUserIds.Length == 0
            ? Array.Empty<User>()
            : await _userService.GetUsersAsync(privateUserIds, ct);
        var usersById = users.ToDictionary(u => u.Id);
        return conversations.Select(
            c => MapExistingConversationResponse(
                c,
                c.PrivateUserId.HasValue ? usersById.GetValueOrDefault(c.PrivateUserId.Value) : null
            )
        ).ToList();
    }

    public async Task<(ConversationResponse Conversation, bool Created)> CreatePrivateAsync(
        Guid userId, CreatePrivateConversationRequest request, CancellationToken ct)
    {
        if (request.UserId == userId)
            throw ApiException.BadRequest(ErrorCodes.SelfReferenceNotAllowed, "Select another user for a private conversation.");

        var otherUser = await _userService.RequireUserAsync(request.UserId, ct);

        var existingId = await _repository.FindPrivateAsync(userId, request.UserId, ct);
        if (existingId.HasValue)
        {
            var existing = await _repository.GetAsync(userId, existingId.Value, ct)
                ?? throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "Conversation changed. Please try again.");

            return (MapExistingConversationResponse(existing, otherUser), false);
        }

        Guid[] participantIds = [userId, request.UserId];
        var conversation = CreateConversation(userId, ConversationType.PRIVATE, null, participantIds);
        _repository.AddConversation(conversation);
        try
        {
            await _repository.SaveAsync(ct);
        }
        catch (DuplicateEntityException)
        {
            var concurrentId = await _repository.FindPrivateAsync(userId, request.UserId, ct);
            if (!concurrentId.HasValue)
                throw;

            var concurrent = await _repository.GetAsync(userId, concurrentId.Value, ct)
                ?? throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "Conversation changed. Please try again.");

            return (MapExistingConversationResponse(concurrent, otherUser), false);
        }

        await _eventBus.PublishAsync(new ConversationCreatedEvent(userId, conversation.Id, participantIds, conversation.Type, conversation.Name, participantIds), ct);
        return (CreatedConversationResponse(conversation, userId, otherUser), true);
    }

    public async Task<ConversationResponse> CreateGroupAsync(Guid userId, CreateGroupConversationRequest request, CancellationToken ct)
    {
        if (request.ParticipantIds.Contains(userId))
            throw ApiException.BadRequest(ErrorCodes.SelfReferenceNotAllowed, "The creator is added automatically.");

        var otherIds = request.ParticipantIds.Distinct().ToArray();
        var participantIds = otherIds.Append(userId).ToArray();
        var users = await _userService.GetUsersAsync(otherIds, ct);
        if (users.Count != otherIds.Length)
            throw ApiException.NotFound(ErrorCodes.UserNotFound, "One or more participants were not found.");

        var conversation = CreateConversation(userId, ConversationType.GROUP, request.Name.Trim(), participantIds);
        _repository.AddConversation(conversation);
        await _repository.SaveAsync(ct);

        await _eventBus.PublishAsync(new ConversationCreatedEvent(userId, conversation.Id, participantIds, conversation.Type, conversation.Name, participantIds), ct);
        return CreatedConversationResponse(conversation, userId);
    }

    public async Task RemoveParticipantAsync(Guid userId, Guid conversationId, Guid participantId, CancellationToken ct)
    {
        ParticipantRemovedEvent removedEvent;
        try
        {
            await using var transaction = await _repository.BeginSerializableTransactionAsync(ct);
            var group = await _repository.GetWithActiveParticipantsAsync(conversationId, ct) ?? throw ConversationNotFound();
            var actor = RequireActiveGroupParticipant(group, userId);
            RequireGroupAdmin(actor);
            if (userId == participantId)
                throw ApiException.BadRequest(ErrorCodes.SelfReferenceNotAllowed, "You cannot remove yourself from the group.");

            var participant = RequireActiveTarget(group, participantId);
            var recipientIds = GetActiveRecipientIds(group);
            participant.LeftAt = DateTime.UtcNow;
            participant.RemovedById = userId;

            removedEvent = new ParticipantRemovedEvent(userId, conversationId, recipientIds, participantId);
            await _repository.SaveAsync(ct);
            await _repository.CommitTransactionAsync(transaction, ct);
        }
        catch (ConcurrentUpdateException)
        {
            throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "Conversation changed. Please try again.");
        }

        await _eventBus.PublishAsync(removedEvent);
    }

    public async Task LeaveAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        ParticipantLeftEvent leftEvent;
        ParticipantRoleChangedEvent? roleChanged = null;
        try
        {
            await using var transaction = await _repository.BeginSerializableTransactionAsync(ct);
            var group = await _repository.GetWithActiveParticipantsAsync(conversationId, ct) ?? throw ConversationNotFound();
            var participant = RequireActiveGroupParticipant(group, userId);
            var recipientIds = GetActiveRecipientIds(group);
            var remaining = group.Participants.Where(p => p.LeftAt == null && p.UserId != userId).ToArray();
            participant.LeftAt = DateTime.UtcNow;
            participant.RemovedById = null;

            // Every participant may leave. Keep a non-empty group administrable.
            if (participant.Role == ConversationParticipantRole.ADMIN
                && remaining.Length > 0 && !remaining.Any(p => p.Role == ConversationParticipantRole.ADMIN))
            {
                var successor = remaining.OrderBy(p => p.JoinedAt).ThenBy(p => p.UserId).First();
                successor.Role = ConversationParticipantRole.ADMIN;
                roleChanged = new ParticipantRoleChangedEvent(userId, conversationId,
                    remaining.Select(p => p.UserId).ToArray(), successor.UserId, successor.Role);
            }

            leftEvent = new ParticipantLeftEvent(userId, conversationId, recipientIds);
            await _repository.SaveAsync(ct);
            await _repository.CommitTransactionAsync(transaction, ct);
        }
        catch (ConcurrentUpdateException)
        {
            throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "Conversation changed. Please try again.");
        }

        await _eventBus.PublishAsync(leftEvent);
        if (roleChanged is not null)
            await _eventBus.PublishAsync(roleChanged);
    }

    public async Task SetParticipantRoleAsync(Guid userId, Guid conversationId, Guid participantId,
        ConversationParticipantRole role, CancellationToken ct)
    {
        if (!Enum.IsDefined(role))
            throw new ArgumentOutOfRangeException(nameof(role), role, "Invalid participant role.");

        ParticipantRoleChangedEvent roleChanged;
        try
        {
            await using var transaction = await _repository.BeginSerializableTransactionAsync(ct);
            var group = await _repository.GetWithActiveParticipantsAsync(conversationId, ct) ?? throw ConversationNotFound();
            var actor = RequireActiveGroupParticipant(group, userId);
            RequireGroupAdmin(actor);
            var participant = RequireActiveTarget(group, participantId);
            if (participant.Role == role)
            {
                await _repository.CommitTransactionAsync(transaction, ct);
                return;
            }

            if (participant.Role == ConversationParticipantRole.ADMIN
                && role == ConversationParticipantRole.MEMBER)
            {
                var hasOtherActiveAdmin = group.Participants.Any(p =>
                    p.LeftAt == null
                    && p.UserId != participantId
                    && p.Role == ConversationParticipantRole.ADMIN);

                if (!hasOtherActiveAdmin)
                    throw ApiException.Conflict(ErrorCodes.LastAdminRequired, "The group must have at least one administrator.");
            }

            participant.Role = role;
            roleChanged = new ParticipantRoleChangedEvent(userId, conversationId, GetActiveRecipientIds(group), participantId, role);
            await _repository.SaveAsync(ct);
            await _repository.CommitTransactionAsync(transaction, ct);
        }
        catch (ConcurrentUpdateException)
        {
            throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "Conversation changed. Please try again.");
        }

        await _eventBus.PublishAsync(roleChanged);
    }

    private static ConversationParticipant RequireActiveGroupParticipant(Conversation conversation, Guid userId)
    {
        var participant = conversation.Participants.SingleOrDefault(p => p.UserId == userId && p.LeftAt == null)
            ?? throw ConversationNotFound();

        if (conversation.Type != ConversationType.GROUP)
            throw ApiException.BadRequest(ErrorCodes.ConversationNotGroup, "This operation is only available for group conversations.");

        return participant;
    }

    private static void RequireGroupAdmin(ConversationParticipant participant)
    {
        if (participant.Role != ConversationParticipantRole.ADMIN)
            throw ApiException.Forbidden(ErrorCodes.Forbidden, "Only group administrators can perform this operation.");
    }

    private static ConversationParticipant RequireActiveTarget(Conversation conversation, Guid participantId) =>
        conversation.Participants.SingleOrDefault(p => p.UserId == participantId && p.LeftAt == null)
        ?? throw ApiException.NotFound(ErrorCodes.ParticipantNotFound, "Active participant not found.");

    private static Guid[] GetActiveRecipientIds(Conversation conversation) =>
        conversation.Participants.Where(p => p.LeftAt == null).Select(p => p.UserId).ToArray();


    public async Task<ConversationResponse> GetAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        var conversation = await _repository.GetAsync(userId, conversationId, ct) ?? throw ConversationNotFound();

        var otherUser = conversation.PrivateUserId.HasValue
            ? await _userService.RequireUserAsync(conversation.PrivateUserId.Value, ct)
            : null;

        return MapExistingConversationResponse(conversation, otherUser);
    }

    public async Task<DateTime> GetActiveParticipantJoinedAtAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        return await _repository.GetActiveParticipantJoinedAtAsync(userId, conversationId, ct) ?? throw ConversationNotFound();
    }

    public Task<IReadOnlyCollection<Guid>> GetActiveParticipantIdsAsync(Guid conversationId, CancellationToken ct)
    {
        return _repository.GetActiveParticipantIdsAsync(conversationId, ct);
    }

    public async Task<IEnumerable<ParticipantResponse>> GetParticipantsAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        _ = await GetActiveParticipantJoinedAtAsync(userId, conversationId, ct);

        var participants = await _repository.GetActiveParticipantsAsync(conversationId, ct);
        return participants.Select(p => new ParticipantResponse(p)).ToList();
    }

    public async Task MarkReadAsync(Guid userId, Guid conversationId, Guid? messageId, CancellationToken ct)
    {
        var joinedAt = await GetActiveParticipantJoinedAtAsync(userId, conversationId, ct);

        var message = messageId.HasValue
            ? await _repository.GetMessageForReadAsync(conversationId, messageId.Value, joinedAt, ct)
              ?? throw ApiException.NotFound(ErrorCodes.MessageNotFound, "Message not found.")
            : await _repository.GetLatestVisibleMessageAsync(conversationId, joinedAt, ct);

        if (message is null)
            return;

        var readAt = DateTime.UtcNow;
        var updated = await _repository.TryAdvanceLastReadAsync(
            conversationId, userId, message.Id, message.CreatedAt, readAt, ct);
        
        if (updated == 0)
            return;

        var recipientIds = await _repository.GetActiveParticipantIdsAsync(conversationId, ct);
        await _eventBus.PublishAsync(new MessagesReadEvent(userId, conversationId, recipientIds, message.Id, readAt), ct);
    }

    public async Task<IEnumerable<Guid>> AddParticipantsAsync(
    Guid userId, Guid conversationId, AddParticipantsRequest request, CancellationToken ct)
    {
        var actor = await _repository.GetActiveParticipantAsync(userId, conversationId, ct) ?? throw ConversationNotFound();
        if (actor.Conversation.Type != ConversationType.GROUP)
            throw ApiException.BadRequest(ErrorCodes.ConversationNotGroup, "Participants can only be added to group conversations.");

        var ids = request.ParticipantIds.Distinct().ToArray();
        var users = await _userService.GetUsersAsync(ids, ct);
        if (users.Count != ids.Length)
            throw ApiException.NotFound(ErrorCodes.UserNotFound, "One or more participants were not found.");

        var recipientIds = (await _repository.GetActiveParticipantsAsync(conversationId, ct))
            .Select(p => p.UserId)
            .ToArray();
        var existing = (await _repository.GetParticipantsByUserIdsAsync(conversationId, ids, ct))
            .ToDictionary(p => p.UserId);

        var now = DateTime.UtcNow;
        var addedParticipantIds = new List<Guid>();

        foreach (var id in ids)
        {
            if (!existing.TryGetValue(id, out var row))
            {
                _repository.AddParticipant(new ConversationParticipant
                {
                    ConversationId = conversationId,
                    UserId = id,
                    Role = ConversationParticipantRole.MEMBER,
                    AddedById = userId,
                    JoinedAt = now
                });
                addedParticipantIds.Add(id);
            }
            else if (row.LeftAt is not null)
            {
                row.LeftAt = null;
                row.RemovedById = null;
                row.AddedById = userId;
                row.JoinedAt = now;
                row.Role = ConversationParticipantRole.MEMBER;
                row.LastReadMessageId = null;
                row.LastReadAt = null;
                addedParticipantIds.Add(id);
            }
        }

        if (addedParticipantIds.Count > 0)
        {
            try
            {
                await _repository.SaveAsync(ct);
            }
            catch (DuplicateEntityException)
            {
                throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "The conversation changed. Please try again.");
            }

            foreach (var participantId in addedParticipantIds)
            {
                await _eventBus.PublishAsync(new ParticipantAddedEvent(
                    userId,
                    conversationId,
                    recipientIds.Append(participantId).ToArray(),
                    participantId), ct);
            }
        }

        return addedParticipantIds;
    }

    private static Conversation CreateConversation(Guid userId, ConversationType type, string? name, Guid[] participantIds)
    {
        var now = DateTime.UtcNow;
        var conversation = new Conversation
        {
            Type = type,
            Name = name,
            CreatedById = userId,
            CreatedAt = now,
            PrivatePairKey = type == ConversationType.PRIVATE
                ? Conversation.BuildPrivatePairKey(participantIds[0], participantIds[1])
                : null
        };

        foreach (var participantId in participantIds)
        {
            conversation.Participants.Add(new ConversationParticipant
            {
                ConversationId = conversation.Id,
                UserId = participantId,
                Role = type == ConversationType.GROUP && participantId == userId
                    ? ConversationParticipantRole.ADMIN
                    : ConversationParticipantRole.MEMBER,
                AddedById = participantId == userId ? null : userId,
                JoinedAt = now
            });
        }

        return conversation;
    }

    private static ConversationResponse MapExistingConversationResponse(ConversationPreviewInternal conversation, User? otherUser = null)
    {
        var message = conversation.LastMessage;
        var preview = message is null ? null : new ConversationMessagePreviewResponse(
            message.IsDeleted ? DeletedMessagePlaceholder : message.Content,
            message.IsDeleted, message.CreatedAt);

        return new ConversationResponse(
            conversation.Id,
            conversation.Type,
            otherUser is null ? conversation.Name : $"{otherUser.FirstName} {otherUser.LastName}",
            otherUser is null ? conversation.AvatarUrl : otherUser.AvatarUrl,
            conversation.CreatedById,
            conversation.CreatedAt,
            conversation.LastMessageAt,
            conversation.Role,
            preview,
            conversation.UnreadCount
        );
    }

    private static ConversationResponse CreatedConversationResponse(Conversation conversation, Guid userId, User? otherUser = null) =>
        new(
            conversation.Id,
            conversation.Type,
            otherUser is null ? conversation.Name : $"{otherUser.FirstName} {otherUser.LastName}",
            otherUser is null ? conversation.AvatarUrl : otherUser.AvatarUrl,
            conversation.CreatedById,
            conversation.CreatedAt,
            conversation.LastMessageAt,
            conversation.Participants.Single(p => p.UserId == userId).Role, null, 0
        );

    private static ApiException ConversationNotFound() =>
        ApiException.NotFound(ErrorCodes.ConversationNotFound, "Conversation not found.");
}
