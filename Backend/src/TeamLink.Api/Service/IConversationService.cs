using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public interface IConversationService
{
    Task<IEnumerable<ConversationResponse>> GetListAsync(Guid userId, CancellationToken ct);
    Task<(ConversationResponse Conversation, bool Created)> CreatePrivateAsync(Guid userId, CreatePrivateConversationRequest request, CancellationToken ct);
    Task<ConversationResponse> CreateGroupAsync(Guid userId, CreateGroupConversationRequest request, CancellationToken ct);
    Task<ConversationResponse> GetAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<DateTime?> GetActiveParticipantJoinedAtAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<IEnumerable<ParticipantResponse>> GetParticipantsAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<IEnumerable<ParticipantResponse>> AddParticipantsAsync(Guid userId, Guid conversationId, AddParticipantsRequest request, CancellationToken ct);
}
