using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public interface IConversationService
{
    Task<IEnumerable<ConversationResponse>> GetListAsync(Guid userId, CancellationToken ct);
    Task<(ConversationResponse Conversation, bool Created)> CreatePrivateAsync(Guid userId, CreatePrivateConversationRequest request, CancellationToken ct);
    Task<ConversationResponse> CreateGroupAsync(Guid userId, CreateGroupConversationRequest request, CancellationToken ct);
    Task RemoveParticipantAsync(Guid userId, Guid conversationId, Guid participantId, CancellationToken ct);
    Task LeaveAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task SetParticipantRoleAsync(Guid userId, Guid conversationId, Guid participantId,
        ConversationParticipantRole role, CancellationToken ct);
    Task<ConversationResponse> GetAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<DateTime> GetActiveParticipantJoinedAtAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<IReadOnlyCollection<Guid>> GetActiveParticipantIdsAsync(Guid conversationId, CancellationToken ct);
    Task<IEnumerable<ParticipantResponse>> GetParticipantsAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<IEnumerable<Guid>> AddParticipantsAsync(Guid userId, Guid conversationId, AddParticipantsRequest request, CancellationToken ct);
    Task MarkReadAsync(Guid userId, Guid conversationId, Guid? messageId, CancellationToken ct);
}
