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
}
