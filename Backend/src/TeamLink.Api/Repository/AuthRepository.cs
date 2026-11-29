using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using TeamLink.Api.Data;
using TeamLink.Api.Model;

namespace TeamLink.Api.Repository;

public sealed class AuthRepository(ApplicationDbContext db)
{
    public Task<User?> FindUserAsync(string email, CancellationToken ct)
    {
        return db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.Email == email, ct);
    }

    public Task<int> UpdateLoginStateAsync(User user, int failedAttempts, DateTime? lockedUntil,
        CancellationToken ct)
    {
        return db.Users.Where(u => u.Id == user.Id && u.PasswordHash == user.PasswordHash &&
                u.FailedLoginAttempts == user.FailedLoginAttempts && u.LockedUntil == user.LockedUntil)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(u => u.FailedLoginAttempts, failedAttempts)
                .SetProperty(u => u.LockedUntil, lockedUntil), ct);
    }

    public Task<Session?> FindSessionByHashAsync(string hash, CancellationToken ct)
    {
        return db.Sessions.AsNoTracking().SingleOrDefaultAsync(s => s.RefreshTokenHash == hash, ct);
    }

    public Task<int> RotateRefreshTokenAsync(Guid sessionId, string oldHash, string newHash,
        DateTime now, CancellationToken ct)
    {
        return db.Sessions.Where(s => s.Id == sessionId && s.RefreshTokenHash == oldHash &&
                s.RevokedAt == null && s.ExpiresAt > now)
            .ExecuteUpdateAsync(setters => setters.SetProperty(s => s.RefreshTokenHash, newHash), ct);
    }

    public Task<int> RevokeSessionAsync(Guid userId, Guid sessionId, DateTime now, CancellationToken ct)
    {
        return db.Sessions.Where(s => s.Id == sessionId && s.UserId == userId && s.RevokedAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(s => s.RevokedAt, (DateTime?)now), ct);
    }

    public Task<User> GetUserAsync(Guid id, CancellationToken ct)
    {
        return db.Users.AsNoTracking().SingleAsync(u => u.Id == id, ct);
    }

    public Task<bool> IsSessionActiveAsync(Guid user, Guid session, CancellationToken ct)
    {
        return db.Sessions.AnyAsync(s => s.Id == session && s.UserId == user &&
            s.RevokedAt == null && s.ExpiresAt > DateTime.UtcNow, ct);
    }

    public void Add(User user)
    {
        db.Users.Add(user);
    }

    public void Add(Session session)
    {
        db.Sessions.Add(session);
    }

    public Task<int> SaveAsync(CancellationToken ct)
    {
        return db.SaveChangesAsync(ct);
    }

    public Task<IDbContextTransaction> BeginAsync(CancellationToken ct)
    {
        return db.Database.BeginTransactionAsync(ct);
    }
}
