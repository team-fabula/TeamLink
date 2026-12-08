using TeamLink.Api.Model;
using TeamLink.Api.Schema.Internal;

namespace TeamLink.Api.Repository;

public interface IConversationRepository
{
    Task<List<ConversationPreviewInternal>> GetListAsync(Guid userId, CancellationToken ct);
    Task<ConversationPreviewInternal?> GetAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<Guid?> FindPrivateAsync(Guid userId, Guid otherUserId, CancellationToken ct);
    Task<TResult> UpdateMembershipAsync<TResult>(Guid conversationId,
        Func<Conversation?, TResult> update, CancellationToken ct);
    void AddConversation(Conversation conversation);
    Task<int> SaveAsync(CancellationToken ct);
}
