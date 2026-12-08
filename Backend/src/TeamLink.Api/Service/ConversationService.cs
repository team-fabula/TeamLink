using TeamLink.Api.EventBus;
using TeamLink.Api.EventBus.Events.Conversations;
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

        await PublishCreatedAsync(userId, conversation, participantIds);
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

        await PublishCreatedAsync(userId, conversation, participantIds);
        return CreatedConversationResponse(conversation, userId);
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

    private ValueTask PublishCreatedAsync(Guid userId, Conversation conversation, Guid[] participantIds) =>
        _eventBus.PublishAsync(new ConversationCreatedEvent(
            userId, conversation.Id, participantIds, conversation.Type, conversation.Name, participantIds));
}
