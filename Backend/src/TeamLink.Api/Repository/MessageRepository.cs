using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;
using TeamLink.Api.Data;
using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;

namespace TeamLink.Api.Repository;

public sealed class MessageRepository : IMessageRepository
{
    private readonly ApplicationDbContext _db;

    public MessageRepository(ApplicationDbContext db)
    {
        _db = db;
    }

    public Task<ConversationParticipant?> GetActiveParticipantAsync(Guid conversationId, Guid userId, CancellationToken ct)
    {
        return _db.ConversationParticipants
            .AsNoTracking()
            .SingleOrDefaultAsync(p => p.ConversationId == conversationId
                                       && p.UserId == userId
                                       && p.LeftAt == null, ct);
    }

    public Task<Conversation?> GetConversationAsync(Guid conversationId, CancellationToken ct)
    {
        return _db.Conversations.SingleOrDefaultAsync(c => c.Id == conversationId, ct);
    }

    public Task<Message?> GetVisibleMessageAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct)
    {
        return WithDetails(_db.Messages)
            .Where(m => m.Id == messageId
                        && m.ConversationId == conversationId
                        && _db.ConversationParticipants.Any(p => p.ConversationId == m.ConversationId
                                                                 && p.UserId == userId
                                                                 && p.LeftAt == null
                                                                 && m.CreatedAt >= p.JoinedAt))
            .SingleOrDefaultAsync(ct);
    }

    public Task<int> UpdateLastMessageAtAsync(Guid conversationId, DateTime at, CancellationToken ct)
    {
        return _db.Conversations
            .Where(c => c.Id == conversationId && (c.LastMessageAt == null || c.LastMessageAt < at))
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.LastMessageAt, at), ct);
    }

    public Task<int> TryUpdateIfNotDeletedAsync(Guid messageId, CancellationToken ct)
    {
        // Keep the row update lock for the transaction after confirming the message is active.
        return _db.Messages
            .Where(m => m.Id == messageId && !m.IsDeleted)
            .ExecuteUpdateAsync(s => s.SetProperty(m => m.IsDeleted, false), ct);
    }

    public Task<int> TryEditMessageAsync(Guid messageId, string content, DateTime editedAt, CancellationToken ct)
    {
        return _db.Messages
            .Where(m => m.Id == messageId && !m.IsDeleted)
            .ExecuteUpdateAsync(s => s
                .SetProperty(m => m.Content, content)
                .SetProperty(m => m.EditedAt, editedAt), ct);
    }

    public Task<int> TryDeleteMessageAsync(Guid messageId, DateTime deletedAt, CancellationToken ct)
    {
        return _db.Messages
            .Where(m => m.Id == messageId && !m.IsDeleted)
            .ExecuteUpdateAsync(s => s
                .SetProperty(m => m.IsDeleted, true)
                .SetProperty(m => m.DeletedAt, deletedAt)
                .SetProperty(m => m.Content, (string?)null), ct);
    }

    public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct)
    {
        return _db.Database.BeginTransactionAsync(ct);
    }

    public Task<List<Message>> GetHistoryAsync(Guid conversationId, DateTime visibleFrom, DateTime? before, Guid? beforeId, int take, CancellationToken ct)
    {
        var query = WithDetails(_db.Messages.AsNoTracking())
            .Where(m => m.ConversationId == conversationId && m.CreatedAt >= visibleFrom);

        if (before.HasValue && beforeId.HasValue)
        {
            var b = before.Value;
            var id = beforeId.Value;
            query = query.Where(m => m.CreatedAt < b || (m.CreatedAt == b && m.Id.CompareTo(id) < 0));
        }
        else if (before.HasValue)
        {
            query = query.Where(m => m.CreatedAt < before.Value);
        }

        return query
            .OrderByDescending(m => m.CreatedAt)
            .ThenByDescending(m => m.Id)
            .Take(take)
            .ToListAsync(ct);
    }

    public Task<List<Message>> SearchAsync(Guid conversationId, DateTime visibleFrom, string query, int take, CancellationToken ct)
    {
        var escaped = query.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
        var pattern = $"%{escaped}%";

        return _db.Messages
            .AsNoTracking()
            .Where(m => m.ConversationId == conversationId
                        && m.CreatedAt >= visibleFrom
                        && !m.IsDeleted
                        && m.Content != null
                        && EF.Functions.ILike(m.Content, pattern, "\\"))
            .Include(m => m.PinnedMessage)
            .OrderByDescending(m => m.CreatedAt)
            .ThenByDescending(m => m.Id)
            .Take(take)
            .ToListAsync(ct);
    }

    public Task<List<PinnedMessage>> GetPinnedAsync(Guid conversationId, DateTime visibleFrom, CancellationToken ct)
    {
        return _db.PinnedMessages
            .AsNoTracking()
            .Where(p => p.ConversationId == conversationId
                        && p.Message.ConversationId == conversationId
                        && p.Message.CreatedAt >= visibleFrom
                        && !p.Message.IsDeleted)
            .Include(p => p.Message)
            .OrderByDescending(p => p.PinnedAt)
            .ToListAsync(ct);
    }

    public void AddMessage(Message message) => _db.Messages.Add(message);

    public void AddReaction(Reaction reaction) => _db.Reactions.Add(reaction);

    public void AddPin(PinnedMessage pin) => _db.PinnedMessages.Add(pin);

    public void RemoveAttachments(IEnumerable<Attachment> attachments) => _db.Attachments.RemoveRange(attachments);

    public void RemoveReaction(Reaction reaction) => _db.Reactions.Remove(reaction);

    public void RemovePin(PinnedMessage pin) => _db.PinnedMessages.Remove(pin);

    public async Task<int> SaveAsync(CancellationToken ct)
    {
        try
        {
            return await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException e) when (IsUniqueViolation(e))
        {
            throw new DuplicateEntityException("Duplicate entity found.", e);
        }
    }

    private static IQueryable<Message> WithDetails(IQueryable<Message> query)
    {
        return query
            .Include(m => m.Reactions)
            .Include(m => m.Attachments)
            .Include(m => m.PinnedMessage)
            .AsSplitQuery();
    }

    private static bool IsUniqueViolation(DbUpdateException e)
    {
        return e.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation
        };
    }
}