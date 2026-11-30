using Microsoft.EntityFrameworkCore.Storage;
using TeamLink.Api.Model;

namespace TeamLink.Api.Repository;

public interface IAuthRepository
{
    Task<User?> FindUserAsync(string email, CancellationToken ct);
    Task<User?> GetUserAsync(Guid id, CancellationToken ct);
    Task<int> UpdateLoginStateAsync(User user, int failedAttempts, DateTime? lockedUntil, CancellationToken ct);
    Task<Session?> FindSessionByHashAsync(string hash, CancellationToken ct);
    Task<int> RotateRefreshTokenAsync(Guid sessionId, string oldHash, string newHash, DateTime now, CancellationToken ct);
    Task<int> RevokeSessionAsync(Guid userId, Guid sessionId, DateTime now, CancellationToken ct);
    Task<bool> IsSessionActiveAsync(Guid user, Guid session, DateTime now, CancellationToken ct);
    void AddUser(User user);
    void AddSession(Session session);
    Task<int> SaveAsync(CancellationToken ct);
    Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct);
}
