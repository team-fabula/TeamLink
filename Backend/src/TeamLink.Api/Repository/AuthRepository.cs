using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;
using TeamLink.Api.Data;
using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;

namespace TeamLink.Api.Repository;

public sealed class AuthRepository : IAuthRepository
{
    private readonly ApplicationDbContext _db;

    public AuthRepository(ApplicationDbContext db)
    {
        _db = db;
    }

    public Task<User?> FindUserAsync(string email, CancellationToken ct)
    {
        return _db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.Email == email, ct);
    }

    public Task<User?> GetUserAsync(Guid id, CancellationToken ct)
    {
        return _db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.Id == id, ct);
    }

    public Task<int> UpdateLoginStateAsync(User user, int failedAttempts, DateTime? lockedUntil, CancellationToken ct)
    {
        return _db.Users
            .Where(u => u.Id == user.Id
                        && u.PasswordHash == user.PasswordHash
                        && u.FailedLoginAttempts == user.FailedLoginAttempts
                        && u.LockedUntil == user.LockedUntil)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(u => u.FailedLoginAttempts, failedAttempts)
                .SetProperty(u => u.LockedUntil, lockedUntil), ct);
    }

    public Task<Session?> FindSessionByHashAsync(string hash, CancellationToken ct)
    {
        return _db.Sessions
            .AsNoTracking()
            .SingleOrDefaultAsync(s => s.RefreshTokenHash == hash, ct);
    }

    public Task<int> RotateRefreshTokenAsync(Guid sessionId, string oldHash, string newHash, DateTime now, CancellationToken ct)
    {
        return _db.Sessions
            .Where(s => s.Id == sessionId
                        && s.RefreshTokenHash == oldHash
                        && s.RevokedAt == null
                        && s.ExpiresAt > now)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.RefreshTokenHash, newHash), ct);
    }

    public Task<int> RevokeSessionAsync(Guid userId, Guid sessionId, DateTime now, CancellationToken ct)
    {
        return _db.Sessions
            .Where(s => s.Id == sessionId
                        && s.UserId == userId
                        && s.RevokedAt == null)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.RevokedAt, (DateTime?)now), ct);
    }

    public Task<bool> IsSessionActiveAsync(Guid user, Guid session, DateTime now, CancellationToken ct)
    {
        return _db.Sessions
            .AnyAsync(s => s.Id == session
                        && s.UserId == user
                        && s.RevokedAt == null
                        && s.ExpiresAt > now, ct);
    }

    public void AddUser(User user)
    {
        _db.Users.Add(user);
    }

    public void AddSession(Session session)
    {
        _db.Sessions.Add(session);
    }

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

    public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct)
    {
        return _db.Database.BeginTransactionAsync(ct);
    }

    private static bool IsUniqueViolation(DbUpdateException e)
    {
        return e.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation
        };
    }
}
