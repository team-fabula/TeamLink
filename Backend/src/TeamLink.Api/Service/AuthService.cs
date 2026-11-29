using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TeamLink.Api.Common;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
namespace TeamLink.Api.Service;
public sealed class AuthService(AuthRepository repository, TokenService tokens)
{
    private static readonly string DummyHash = BCrypt.Net.BCrypt.HashPassword("dummy-password-not-used", 12);
    private static string Normalize(string email) => email.Trim().ToLowerInvariant();
    // Prehash to avoid bcrypt's 72-byte input limit, including Unicode passwords.
    private static string PasswordInput(string password) => Convert.ToBase64String(SHA384.HashData(Encoding.UTF8.GetBytes(password)));
    private static ApiException InvalidLogin() => new(401, "INVALID_LOGIN", "Email or password is incorrect. Please try again.");
    private static ApiException InvalidSession() => new(401, "INVALID_SESSION", "Session is invalid or expired.");
    private static UserResponse ToUser(User u) => new(u.Id, u.FirstName, u.LastName, u.Email);
    public async Task<UserResponse> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        if (request.Password != request.ConfirmPassword || !request.Password.Any(char.IsLetter) || !request.Password.Any(char.IsDigit) || string.IsNullOrWhiteSpace(request.FirstName) || string.IsNullOrWhiteSpace(request.LastName))
            throw new ApiException(400, "INVALID_REGISTRATION", "Names are required and password must contain a letter and digit.");
        var user = new User { FirstName = request.FirstName.Trim(), LastName = request.LastName.Trim(), Email = Normalize(request.Email), PasswordHash = BCrypt.Net.BCrypt.HashPassword(PasswordInput(request.Password), 12), CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
        repository.Add(user);
        try { await repository.SaveAsync(ct); }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation }) { throw new ApiException(409, "EMAIL_EXISTS", "Email is already registered."); }
        return ToUser(user);
    }
    public async Task<(TokenResponse Response, SessionPlatform Platform, string Refresh)> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        await using var tx = await repository.BeginAsync(ct);
        var user = await repository.LockUserAsync(Normalize(request.Email), ct);
        if (user is null) { BCrypt.Net.BCrypt.Verify(PasswordInput(request.Password), DummyHash); throw InvalidLogin(); }
        var now = DateTime.UtcNow;
        if (user.LockedUntil > now) throw InvalidLogin();
        if (user.LockedUntil != null) { user.LockedUntil = null; user.FailedLoginAttempts = 0; }
        if (!BCrypt.Net.BCrypt.Verify(PasswordInput(request.Password), user.PasswordHash))
        {
            if (++user.FailedLoginAttempts >= 5) user.LockedUntil = now.AddMinutes(15);
            await repository.SaveAsync(ct); await tx.CommitAsync(ct); throw InvalidLogin();
        }
        user.FailedLoginAttempts = 0; user.LockedUntil = null;
        var refresh = TokenService.NewRefreshToken();
        var session = new Session { UserId = user.Id, RefreshTokenHash = TokenService.HashRefreshToken(refresh), Platform = request.Platform!.Value, DeviceInfo = request.DeviceInfo, CreatedAt = now, ExpiresAt = now.AddDays(30) };
        repository.Add(session); await repository.SaveAsync(ct); await tx.CommitAsync(ct);
        return Result(user, session, refresh);
    }
    public async Task<(TokenResponse Response, SessionPlatform Platform, string Refresh)> RefreshAsync(string refresh, CancellationToken ct)
    {
        await using var tx = await repository.BeginAsync(ct);
        var session = await repository.LockSessionAsync(TokenService.HashRefreshToken(refresh), ct);
        if (session is null || session.RevokedAt != null || session.ExpiresAt <= DateTime.UtcNow) throw InvalidSession();
        var user = await repository.GetUserAsync(session.UserId, ct);
        var next = TokenService.NewRefreshToken(); session.RefreshTokenHash = TokenService.HashRefreshToken(next);
        await repository.SaveAsync(ct); await tx.CommitAsync(ct);
        return Result(user, session, next);
    }
    public async Task LogoutAsync(Guid userId, Guid sessionId, CancellationToken ct)
    {
        var session = await repository.FindSessionAsync(sessionId, ct);
        if (session is null || session.UserId != userId) throw InvalidSession();
        session.RevokedAt = DateTime.UtcNow; await repository.SaveAsync(ct);
    }
    private (TokenResponse, SessionPlatform, string) Result(User user, Session session, string refresh) => (new(tokens.CreateAccessToken(session), session.Platform == SessionPlatform.WEB ? null : refresh, 900, ToUser(user)), session.Platform, refresh);
}
