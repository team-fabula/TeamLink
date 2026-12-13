using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;
using TeamLink.Api.Data;
using TeamLink.Api.Exceptions;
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
        var pairKey = Conversation.BuildPrivatePairKey(userId, otherUserId);
        return _db.Conversations
            .AsNoTracking()
            .Where(c => c.Type == ConversationType.PRIVATE && c.PrivatePairKey == pairKey)
            .OrderBy(c => c.CreatedAt)
            .ThenBy(c => c.Id)
            .Select(c => (Guid?)c.Id)
            .FirstOrDefaultAsync(ct);
    }

    public async Task<IDbContextTransaction> BeginSerializableTransactionAsync(CancellationToken ct)
    {
        try
        {
            return await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        }
        catch (PostgresException e) when (IsSerializationFailure(e))
        {
            throw new ConcurrentUpdateException("Conversation changed.", e);
        }
    }

    public async Task<Conversation?> GetWithActiveParticipantsAsync(Guid conversationId, CancellationToken ct)
    {
        try
        {
            return await _db.Conversations
                .Include(c => c.Participants.Where(p => p.LeftAt == null))
                .SingleOrDefaultAsync(c => c.Id == conversationId, ct);
        }
        catch (PostgresException e) when (IsSerializationFailure(e))
        {
            throw new ConcurrentUpdateException("Conversation changed.", e);
        }
    }

    public async Task CommitTransactionAsync(IDbContextTransaction transaction, CancellationToken ct)
    {
        try
        {
            await transaction.CommitAsync(ct);
        }
        catch (PostgresException e) when (IsSerializationFailure(e))
        {
            throw new ConcurrentUpdateException("Conversation changed.", e);
        }
    }

    public Task<ConversationParticipant?> GetActiveParticipantAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        return _db.ConversationParticipants
            .AsNoTracking()
            .Include(p => p.Conversation)
            .SingleOrDefaultAsync(p => p.ConversationId == conversationId
                                       && p.UserId == userId
                                       && p.LeftAt == null, ct);
    }

    public Task<DateTime?> GetActiveParticipantJoinedAtAsync(Guid userId, Guid conversationId, CancellationToken ct)
    {
        return _db.ConversationParticipants
            .AsNoTracking()
            .Where(p => p.ConversationId == conversationId && p.UserId == userId && p.LeftAt == null)
            .Select(p => (DateTime?)p.JoinedAt)
            .SingleOrDefaultAsync(ct);
    }

    public async Task<IReadOnlyCollection<Guid>> GetActiveParticipantIdsAsync(Guid conversationId, CancellationToken ct)
    {
        return await _db.ConversationParticipants
            .AsNoTracking()
            .Where(p => p.ConversationId == conversationId && p.LeftAt == null)
            .Select(p => p.UserId)
            .ToListAsync(ct);
    }

    public Task<List<ConversationParticipant>> GetActiveParticipantsAsync(Guid conversationId, CancellationToken ct)
    {
        return _db.ConversationParticipants
            .AsNoTracking()
            .Include(p => p.User)
            .Where(p => p.ConversationId == conversationId && p.LeftAt == null)
            .OrderBy(p => p.JoinedAt)
            .ThenBy(p => p.UserId)
            .ToListAsync(ct);
    }

    public Task<List<ConversationParticipant>> GetParticipantsByUserIdsAsync(Guid conversationId, Guid[] userIds, CancellationToken ct)
    {
        return _db.ConversationParticipants
            .Where(p => p.ConversationId == conversationId && userIds.Contains(p.UserId))
            .ToListAsync(ct);
    }

    public void AddParticipant(ConversationParticipant participant) => _db.ConversationParticipants.Add(participant);

    public Task<Message?> GetMessageForReadAsync(Guid conversationId, Guid messageId, DateTime visibleFrom, CancellationToken ct)
    {
        return _db.Messages
            .AsNoTracking()
            .SingleOrDefaultAsync(m => m.Id == messageId && m.ConversationId == conversationId && m.CreatedAt >= visibleFrom, ct);
    }

    public Task<Message?> GetLatestVisibleMessageAsync(Guid conversationId, DateTime visibleFrom, CancellationToken ct)
    {
        return _db.Messages
            .AsNoTracking()
            .Where(m => m.ConversationId == conversationId && m.CreatedAt >= visibleFrom)
            .OrderByDescending(m => m.CreatedAt)
            .ThenByDescending(m => m.Id)
            .FirstOrDefaultAsync(ct);
    }

    public Task<int> TryAdvanceLastReadAsync(
        Guid conversationId, Guid userId, Guid messageId, DateTime messageCreatedAt, DateTime readAt, CancellationToken ct)
    {
        return _db.ConversationParticipants
            .Where(p => p.ConversationId == conversationId
                        && p.UserId == userId
                        && p.LeftAt == null
                        && (p.LastReadMessage == null
                            || p.LastReadMessage.CreatedAt < messageCreatedAt
                            || (p.LastReadMessage.CreatedAt == messageCreatedAt
                                && p.LastReadMessage.Id.CompareTo(messageId) < 0)))
            .ExecuteUpdateAsync(s => s
                .SetProperty(p => p.LastReadMessageId, messageId)
                .SetProperty(p => p.LastReadAt, readAt), ct);
    }

    public void AddConversation(Conversation conversation) => _db.Conversations.Add(conversation);


    public async Task<int> SaveAsync(CancellationToken ct)
    {
        try
        {
            return await _db.SaveChangesAsync(ct);
        }
        catch (PostgresException e) when (IsSerializationFailure(e))
        {
            throw new ConcurrentUpdateException("Conversation changed.", e);
        }
        catch (DbUpdateException e) when (e.InnerException is PostgresException postgresException
                                         && IsSerializationFailure(postgresException))
        {
            throw new ConcurrentUpdateException("Conversation changed.", e);
        }
        catch (DbUpdateException e) when (IsUniqueViolation(e))
        {
            throw new DuplicateEntityException("Duplicate entity found.", e);
        }
    }

    private static bool IsSerializationFailure(PostgresException e) =>
        e.SqlState == PostgresErrorCodes.SerializationFailure;

    private static bool IsUniqueViolation(DbUpdateException e)
    {
        return e.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation
        };
    }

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
