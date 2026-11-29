using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;
using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Service;

public sealed class AuthService(AuthRepository repository, TokenService tokens, IOptions<AuthSettings> options)
{
    private AuthSettings Settings => options.Value;
    private static readonly string DummyHash = BCrypt.Net.BCrypt.HashPassword("dummy-password-not-used", 12);

    public async Task<UserResponse> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        if (request.Password != request.ConfirmPassword || !request.Password.Any(char.IsLetter) ||
            !request.Password.Any(char.IsDigit) || string.IsNullOrWhiteSpace(request.FirstName) ||
            string.IsNullOrWhiteSpace(request.LastName))
        {
            throw new ApiException(400, "INVALID_REGISTRATION", "Names are required and password must contain a letter and digit.");
        }

        var user = new User
        {
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Email = Normalize(request.Email),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(PasswordInput(request.Password), Settings.PasswordWorkFactor),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        repository.Add(user);
        try
        {
            await repository.SaveAsync(ct);
        }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw new ApiException(409, "EMAIL_EXISTS", "Email is already registered.");
        }

        return ToUser(user);
    }

    public async Task<(TokenResponse Response, SessionPlatform Platform, string Refresh)> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var email = Normalize(request.Email);
        var password = PasswordInput(request.Password);
        string? verifiedHash = null;
        var validPassword = false;

        while (true)
        {
            ct.ThrowIfCancellationRequested();
            var user = await repository.FindUserAsync(email, ct);
            if (user is null)
            {
                BCrypt.Net.BCrypt.Verify(password, DummyHash);
                throw InvalidLogin();
            }

            if (user.LockedUntil > DateTime.UtcNow)
            {
                throw InvalidLogin();
            }

            // Verify outside the transaction and retry only if the stored password changes.
            if (verifiedHash != user.PasswordHash)
            {
                validPassword = BCrypt.Net.BCrypt.Verify(password, user.PasswordHash);
                verifiedHash = user.PasswordHash;
            }

            var now = DateTime.UtcNow;
            if (!validPassword)
            {
                var attempts = user.LockedUntil.HasValue ? 1 : user.FailedLoginAttempts + 1;
                DateTime? lockedUntil = attempts >= Settings.MaxFailedLoginAttempts
                    ? now.AddMinutes(Settings.LockoutMinutes)
                    : null;

                if (await repository.UpdateLoginStateAsync(user, attempts, lockedUntil, ct) == 1)
                {
                    throw InvalidLogin();
                }

                continue;
            }

            var refresh = TokenService.NewRefreshToken();
            var session = new Session
            {
                UserId = user.Id,
                RefreshTokenHash = TokenService.HashRefreshToken(refresh),
                Platform = request.Platform!.Value,
                DeviceInfo = request.DeviceInfo,
                CreatedAt = now,
                ExpiresAt = now.AddDays(Settings.RefreshTokenDays)
            };

            var result = Result(user, session, refresh);

            // Keep the transaction limited to resetting login state and inserting the session.
            // Disposal rolls back uncommitted changes if an exception occurs.
            await using var transaction = await repository.BeginAsync(ct);
            if (await repository.UpdateLoginStateAsync(user, 0, null, ct) != 1)
            {
                continue;
            }

            repository.Add(session);
            await repository.SaveAsync(ct);
            await transaction.CommitAsync(ct);
            return result;
        }
    }

    public async Task<(TokenResponse Response, SessionPlatform Platform, string Refresh)> RefreshAsync(string refresh, CancellationToken ct)
    {
        var oldHash = TokenService.HashRefreshToken(refresh);
        var session = await repository.FindSessionByHashAsync(oldHash, ct);
        if (session is null || session.RevokedAt != null || session.ExpiresAt <= DateTime.UtcNow)
        {
            throw InvalidSession();
        }

        var user = await repository.GetUserAsync(session.UserId, ct);
        var next = TokenService.NewRefreshToken();
        var result = Result(user, session, next);

        // Only one request can replace the same refresh token.
        var updated = await repository.RotateRefreshTokenAsync(session.Id, oldHash,
            TokenService.HashRefreshToken(next), DateTime.UtcNow, ct);

        if (updated != 1)
        {
            throw InvalidSession();
        }

        return result;
    }

    public async Task LogoutAsync(Guid userId, Guid sessionId, CancellationToken ct)
    {
        if (await repository.RevokeSessionAsync(userId, sessionId, DateTime.UtcNow, ct) != 1)
        {
            throw InvalidSession();
        }
    }

    public Task<bool> IsSessionActiveAsync(Guid userId, Guid sessionId, CancellationToken ct)
    {
        return repository.IsSessionActiveAsync(userId, sessionId, ct);
    }

    private (TokenResponse, SessionPlatform, string) Result(User user, Session session, string refresh)
    {
        var response = new TokenResponse(tokens.CreateAccessToken(session),
            session.Platform == SessionPlatform.WEB ? null : refresh,
            Settings.AccessTokenMinutes * 60, ToUser(user));

        return (response, session.Platform, refresh);
    }

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();

    // Prehash to avoid bcrypt's 72-byte input limit, including Unicode passwords.
    private static string PasswordInput(string password)
    {
        return Convert.ToBase64String(SHA384.HashData(Encoding.UTF8.GetBytes(password)));
    }

    private static ApiException InvalidLogin()
    {
        return new ApiException(401, "INVALID_LOGIN", "Email or password is incorrect. Please try again.");
    }

    private static ApiException InvalidSession()
    {
        return new ApiException(401, "INVALID_SESSION", "Session is invalid or expired.");
    }

    private static UserResponse ToUser(User user)
    {
        return new UserResponse(user.Id, user.FirstName, user.LastName, user.Email);
    }
}
