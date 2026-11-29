using Microsoft.EntityFrameworkCore;
using TeamLink.Api.Data;
using TeamLink.Api.Model;
namespace TeamLink.Api.Repository;
public sealed class AuthRepository(ApplicationDbContext db)
{
    public Task<User?> FindUserAsync(string email, CancellationToken ct) => db.Users.SingleOrDefaultAsync(u => u.Email == email, ct);
    public async Task<User?> LockUserAsync(string email, CancellationToken ct) => (await db.Users.FromSqlInterpolated($"SELECT * FROM \"Users\" WHERE \"Email\" = {email} FOR UPDATE").AsTracking().ToListAsync(ct)).SingleOrDefault();
    public async Task<Session?> LockSessionAsync(string hash, CancellationToken ct) => (await db.Sessions.FromSqlInterpolated($"SELECT * FROM \"Sessions\" WHERE \"RefreshTokenHash\" = {hash} FOR UPDATE").AsTracking().ToListAsync(ct)).SingleOrDefault();
    public Task<Session?> FindSessionAsync(Guid id, CancellationToken ct) => db.Sessions.SingleOrDefaultAsync(s => s.Id == id, ct);
    public Task<User> GetUserAsync(Guid id, CancellationToken ct) => db.Users.SingleAsync(u => u.Id == id, ct);
    public Task<bool> IsSessionActiveAsync(Guid user, Guid session, CancellationToken ct) => db.Sessions.AnyAsync(s => s.Id == session && s.UserId == user && s.RevokedAt == null && s.ExpiresAt > DateTime.UtcNow, ct);
    public void Add(User user) => db.Users.Add(user);
    public void Add(Session session) => db.Sessions.Add(session);
    public Task<int> SaveAsync(CancellationToken ct) => db.SaveChangesAsync(ct);
    public Task<Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction> BeginAsync(CancellationToken ct) => db.Database.BeginTransactionAsync(ct);
}
