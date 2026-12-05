using Microsoft.EntityFrameworkCore.Storage;
using TeamLink.Api.Model;

namespace TeamLink.Api.Repository;

public interface IMessageRepository
{
    void AddReaction(Reaction reaction);
    void AddPin(PinnedMessage pin);

    Task<ConversationParticipant?> GetActiveParticipantAsync(Guid conversationId, Guid userId, CancellationToken ct);
    Task<Conversation?> GetConversationAsync(Guid conversationId, CancellationToken ct);

    Task<Message?> GetMessageAsync(Guid messageId, CancellationToken ct);
    Task<Message?> GetMessageForUpdateAsync(Guid messageId, CancellationToken ct);

    Task<List<Message>> GetHistoryAsync(Guid conversationId, DateTime visibleFrom, DateTime? before, Guid? beforeId, int take, CancellationToken ct);
    Task<List<Message>> SearchAsync(Guid conversationId, DateTime visibleFrom, string query, int take, CancellationToken ct);
    Task<List<Message>> GetPinnedAsync(Guid conversationId, DateTime visibleFrom, CancellationToken ct);
    
    Task<int> UpdateLastMessageAtAsync(Guid conversationId, DateTime at, CancellationToken ct);

    void AddMessage(Message message);
    void RemoveAttachments(IEnumerable<Attachment> attachments);
    void RemoveReaction(Reaction reaction);
    void RemovePin(PinnedMessage pin);

    Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct);
    Task<int> SaveAsync(CancellationToken ct);
}