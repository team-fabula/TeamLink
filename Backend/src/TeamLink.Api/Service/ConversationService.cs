using TeamLink.Api.EventBus;
using TeamLink.Api.EventBus.Events.Conversations;
using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public sealed class ConversationService : IConversationService
{
    private const int MaxGroupParticipants = 100;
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
            .Distinct().ToArray();
        if (privateUserIds.Length == 0)
            return conversations;

        var users = await _userService.GetUsersAsync(privateUserIds, ct);
        var usersById = users.ToDictionary(u => u.Id);
        return conversations.Select(c => c with
        {
            PrivateUser = c.PrivateUserId.HasValue ? usersById.GetValueOrDefault(c.PrivateUserId.Value) : null
        }).ToList();
    }

    public async Task<(ConversationResponse Conversation, bool Created)> CreatePrivateAsync(
        Guid userId, CreatePrivateConversationRequest request, CancellationToken ct)
    {
        if (request.UserId == Guid.Empty || request.UserId == userId)
            throw ApiException.BadRequest(ErrorCodes.ValidationFailed, "Select another user for a private conversation.");

        var otherUser = await _userService.GetUserAsync(request.UserId, ct);
        await using var transaction = await _repository.BeginTransactionAsync(ct);
        await _repository.LockPrivatePairAsync(userId, request.UserId, ct);

        var existingId = await _repository.FindPrivateAsync(userId, request.UserId, ct);
        if (existingId.HasValue)
        {
            var existing = await _repository.GetAsync(userId, existingId.Value, ct)
                ?? throw ApiException.Conflict(ErrorCodes.ConcurrentUpdate, "Conversation changed. Please try again.");
            await transaction.CommitAsync(ct);
            return (existing with { PrivateUser = otherUser }, false);
        }

        Guid[] participantIds = [userId, request.UserId];
        var conversation = CreateConversation(userId, ConversationType.PRIVATE, null, participantIds);
        _repository.AddConversation(conversation);
        await _repository.SaveAsync(ct);
        await transaction.CommitAsync(ct);

        await PublishCreatedAsync(userId, conversation, participantIds);
        return (CreatedResponse(conversation, userId, otherUser), true);
    }

    public async Task<ConversationResponse> CreateGroupAsync(Guid userId, CreateGroupConversationRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            throw ApiException.BadRequest(ErrorCodes.ValidationFailed, "Group name must not be empty.");

        var participantIds = request.ParticipantIds.Append(userId).Distinct().ToArray();
        if (participantIds.Contains(Guid.Empty))
            throw ApiException.BadRequest(ErrorCodes.ValidationFailed, "Invalid participant id.");
        if (participantIds.Length < 2 || participantIds.Length > MaxGroupParticipants)
            throw ApiException.BadRequest(ErrorCodes.ValidationFailed, "A group must have between 2 and 100 participants.");

        var otherIds = participantIds.Where(id => id != userId).ToArray();
        var users = await _userService.GetUsersAsync(otherIds, ct);
        if (users.Count != otherIds.Length)
            throw ApiException.NotFound(ErrorCodes.UserNotFound, "One or more participants were not found.");

        var conversation = CreateConversation(userId, ConversationType.GROUP, request.Name.Trim(), participantIds);
        _repository.AddConversation(conversation);
        await _repository.SaveAsync(ct);

        await PublishCreatedAsync(userId, conversation, participantIds);
        return CreatedResponse(conversation, userId);
    }

    private static Conversation CreateConversation(Guid userId, ConversationType type, string? name, Guid[] participantIds)
    {
        var now = DateTime.UtcNow;
        var conversation = new Conversation
        {
            Type = type,
            Name = name,
            CreatedById = userId,
            CreatedAt = now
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

    private static ConversationResponse CreatedResponse(Conversation conversation, Guid userId, PublicUserResponse? otherUser = null) =>
        new(conversation.Id, conversation.Type, conversation.Name, conversation.AvatarUrl,
            conversation.CreatedById, conversation.CreatedAt, conversation.LastMessageAt,
            conversation.Participants.Single(p => p.UserId == userId).Role,
            otherUser?.Id, null, 0, otherUser);

    private ValueTask PublishCreatedAsync(Guid userId, Conversation conversation, Guid[] participantIds) =>
        _eventBus.PublishAsync(new ConversationCreatedEvent(
            userId, conversation.Id, participantIds, conversation.Type, conversation.Name, participantIds));
}
