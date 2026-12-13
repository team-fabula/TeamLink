using Microsoft.EntityFrameworkCore.Storage;
using TeamLink.Api.Model;
using TeamLink.Api.Schema.Internal;

namespace TeamLink.Api.Repository;

public interface IConversationRepository
{
    Task<List<ConversationPreviewInternal>> GetListAsync(Guid userId, CancellationToken ct);
    Task<ConversationPreviewInternal?> GetAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<Guid?> FindPrivateAsync(Guid userId, Guid otherUserId, CancellationToken ct);
    Task<IDbContextTransaction> BeginSerializableTransactionAsync(CancellationToken ct);
    Task<Conversation?> GetWithActiveParticipantsAsync(Guid conversationId, CancellationToken ct);
    Task CommitTransactionAsync(IDbContextTransaction transaction, CancellationToken ct);
    void AddConversation(Conversation conversation);
    Task<int> SaveAsync(CancellationToken ct);
    Task<Message?> GetMessageForReadAsync(Guid conversationId, Guid messageId, DateTime visibleFrom, CancellationToken ct);
    Task<Message?> GetLatestVisibleMessageAsync(Guid conversationId, DateTime visibleFrom, CancellationToken ct);
    Task<int> TryAdvanceLastReadAsync(Guid conversationId, Guid userId, Guid messageId, DateTime messageCreatedAt, DateTime readAt, CancellationToken ct);
    Task<ConversationParticipant?> GetActiveParticipantAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<DateTime?> GetActiveParticipantJoinedAtAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<IReadOnlyCollection<Guid>> GetActiveParticipantIdsAsync(Guid conversationId, CancellationToken ct);
    Task<List<ConversationParticipant>> GetActiveParticipantsAsync(Guid conversationId, CancellationToken ct);
    Task<List<ConversationParticipant>> GetParticipantsByUserIdsAsync(Guid conversationId, Guid[] userIds, CancellationToken ct);
    void AddParticipant(ConversationParticipant participant);
}
