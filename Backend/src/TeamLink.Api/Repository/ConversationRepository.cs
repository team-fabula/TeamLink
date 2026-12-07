using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using TeamLink.Api.Data;
using TeamLink.Api.Model;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Internal;

namespace TeamLink.Api.Repository;

public sealed class ConversationRepository : IConversationRepository
{
    private readonly ApplicationDbContext _db;

    public ConversationRepository(ApplicationDbContext db)
    {
        _db = db;
    }

    public Task<List<ConversationPreviewInternal>> GetListAsync(Guid userId, CancellationToken ct)
    {
        return ChatList(userId).ToListAsync(ct);
    }

    public Task<ConversationPreviewInternal?> GetAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        return ChatList(userId, conversationId).SingleOrDefaultAsync(ct);
    }

    public Task<Guid?> FindPrivateAsync(Guid userId, Guid otherUserId, CancellationToken ct)
    {
        return _db.Conversations
            .AsNoTracking()
            .Where(c => c.Type == ConversationType.PRIVATE
                        && c.Participants.Count == 2
                        && c.Participants.Any(p => p.UserId == userId && p.LeftAt == null)
                        && c.Participants.Any(p => p.UserId == otherUserId && p.LeftAt == null))
            .OrderBy(c => c.CreatedAt)
            .ThenBy(c => c.Id)
            .Select(c => (Guid?)c.Id)
            .FirstOrDefaultAsync(ct);
    }

    public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct) =>
        _db.Database.BeginTransactionAsync(ct);

    public async Task LockPrivatePairAsync(Guid userId, Guid otherUserId, CancellationToken ct)
    {
        // Both directions use the same transaction lock, preventing duplicate private chats.
        var ids = new[] { userId, otherUserId }.OrderBy(id => id).ToArray();
        var key = $"private:{ids[0]}:{ids[1]}";
        await _db.Database.ExecuteSqlAsync(
            $"SELECT pg_advisory_xact_lock(hashtextextended({key}, 0))", ct);
    }

    public void AddConversation(Conversation conversation) => _db.Conversations.Add(conversation);

    public Task<int> SaveAsync(CancellationToken ct) => _db.SaveChangesAsync(ct);

    private IQueryable<ConversationPreviewInternal> ChatList(Guid userId, Guid? conversationId = null)
    {
        // The chat list may read message tables directly.
        return _db.ConversationParticipants
            .AsNoTracking()
            // Include only active memberships belonging to the current user.
            .Where(p => p.UserId == userId && p.LeftAt == null
                        && (conversationId == null || p.ConversationId == conversationId))
            // Empty conversations are ordered by creation time.
            .OrderByDescending(p => p.Conversation.LastMessageAt ?? p.Conversation.CreatedAt)
            .ThenByDescending(p => p.ConversationId)
            .Select(p => new ConversationPreviewInternal(
                p.ConversationId,
                p.Conversation.Type,
                p.Conversation.Name,
                p.Conversation.AvatarUrl,
                p.Conversation.CreatedById,
                p.Conversation.CreatedAt,
                p.Conversation.LastMessageAt,
                p.Role,
                // Find the other active participant for private chats.
                p.Conversation.Type == ConversationType.PRIVATE
                    ? p.Conversation.Participants
                        .Where(other => other.UserId != userId && other.LeftAt == null)
                        .Select(other => (Guid?)other.UserId)
                        .FirstOrDefault()
                    : null,
                // Preview only messages within the member's history access.
                p.Conversation.Messages
                    .Where(m => m.CreatedAt >= p.JoinedAt)
                    .OrderByDescending(m => m.CreatedAt)
                    .ThenByDescending(m => m.Id)
                    .Select(m => new ConversationMessagePreviewInternal(
                        m.Content,
                        m.IsDeleted, m.CreatedAt))
                    .FirstOrDefault(),
                // Count incoming, non-deleted messages after the last read position.
                p.Conversation.Messages.Count(m => m.CreatedAt >= p.JoinedAt
                    && m.SenderId != userId && !m.IsDeleted
                    && (p.LastReadMessage != null
                        ? m.CreatedAt > p.LastReadMessage.CreatedAt
                          || (m.CreatedAt == p.LastReadMessage.CreatedAt
                              && m.Id.CompareTo(p.LastReadMessage.Id) > 0)
                        : p.LastReadAt == null || m.CreatedAt > p.LastReadAt))));
    }
}
