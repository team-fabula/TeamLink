using Microsoft.EntityFrameworkCore;
using TeamLink.Api.Data;
using TeamLink.Api.Model;

namespace TeamLink.Api.Repository;

public sealed class PermissionRepository(ApplicationDbContext db)
{
    public Task<ConversationParticipant?> MembershipAsync(Guid user, Guid conversation, CancellationToken ct)
    {
        return db.ConversationParticipants.AsNoTracking().Include(p => p.Conversation)
            .SingleOrDefaultAsync(p => p.UserId == user && p.ConversationId == conversation &&
                p.LeftAt == null && p.RemovedById == null, ct);
    }

    public Task<Message?> MessageAsync(Guid id, CancellationToken ct)
    {
        return db.Messages.AsNoTracking().SingleOrDefaultAsync(m => m.Id == id, ct);
    }
}
