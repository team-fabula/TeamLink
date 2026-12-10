using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;
using TeamLink.Api.EventBus;
using TeamLink.Api.EventBus.Events.Auth;
using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Service;

public sealed class AuthService : IAuthService
{
    private readonly IAuthRepository _authRepository;
    private readonly ITokenService _tokenService;
    private readonly IEventBus _eventBus;
    private readonly AuthSettings _authSettings;
    private readonly IPasswordHasherService _passwordHasherService;

    public AuthService(
        IAuthRepository authRepository,
        ITokenService tokenService,
        IPasswordHasherService passwordHasherService,
        IOptions<AuthSettings> options,
        IEventBus eventBus)
    {
        _authRepository = authRepository;
        _tokenService = tokenService;
        _authSettings = options.Value;
        _passwordHasherService = passwordHasherService;
        _eventBus = eventBus;
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var platform = request.Platform!.Value;

        var user = new User
        {
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Email = NormalizeEmail(request.Email),
            PasswordHash = _passwordHasherService.Hash(request.Password),
            CreatedAt = now,
            UpdatedAt = now
        };

        var (session, authResult) = BuildSessionAndTokens(user, platform, request.DeviceInfo, now);

        try
        {
            _authRepository.AddUser(user);
            _authRepository.AddSession(session);
            await _authRepository.SaveAsync(ct);
        }
        catch (DuplicateEntityException)
        {
            throw ApiException.Conflict(ErrorCodes.EmailExists, "Email is already registered.");
        }

        return authResult;
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var email = NormalizeEmail(request.Email);
        string? verifiedHash = null;
        var isPasswordValid = false;

        for (var attempt = 0; attempt < 3; attempt++)
        {
            ct.ThrowIfCancellationRequested();

            var user = await _authRepository.FindUserAsync(email, ct);
            if (user is null)
            {
                _passwordHasherService.VerifyDummy(request.Password);
                throw InvalidLogin();
            }

            if (user.LockedUntil > DateTime.UtcNow)
                throw InvalidLogin();

            if (verifiedHash != user.PasswordHash)
            {
                isPasswordValid = _passwordHasherService.Verify(request.Password, user.PasswordHash);
                verifiedHash = user.PasswordHash;
            }

            if (!isPasswordValid)
            {
                if (await TryRecordFailedAttemptAsync(user, ct))
                {
                    throw InvalidLogin();
                }
                continue;
            }

            var loginResult = await TryCreateSessionAsync(user, request, ct);
            if (loginResult is not null)
            {
                return loginResult;
            }
        }

        throw InvalidLogin();
    }

    public async Task<AuthResult> RefreshAsync(string? refreshToken, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            throw InvalidSession();

        var now = DateTime.UtcNow;
        var oldHash = _tokenService.HashRefreshToken(refreshToken);

        var session = await _authRepository.FindSessionByHashAsync(oldHash, ct);
        if (session is null || session.RevokedAt is not null || session.ExpiresAt <= now)
            throw InvalidSession();

        var user = await _authRepository.GetUserAsync(session.UserId, ct);
        if (user is null)
            throw InvalidSession();

        var (nextRefreshToken, nextHash) = _tokenService.NewRefreshToken();

        // Only one request can replace the same refresh token.
        var updated = await _authRepository.RotateRefreshTokenAsync(session.Id, oldHash, nextHash, now, ct);
        if (updated != 1)
        {
            throw InvalidSession();
        }

        var accessToken = _tokenService.CreateAccessToken(session);
        var responseRefreshToken = session.Platform == SessionPlatform.WEB ? null : nextRefreshToken;
        var tokenResponse = new TokenResponse(
            AccessToken: accessToken,
            RefreshToken: responseRefreshToken,
            ExpiresIn: _authSettings.AccessTokenMinutes * 60,
            User: new UserResponse(user)
        );

        return new AuthResult(tokenResponse, session.Platform, nextRefreshToken);
    }

    public async Task LogoutAsync(Guid userId, Guid sessionId, CancellationToken ct)
    {
        var revoked = await _authRepository.RevokeSessionAsync(userId, sessionId, DateTime.UtcNow, ct);
        if (revoked == 1)
            await _eventBus.PublishAsync(new SessionRevokedEvent(userId, sessionId), ct);
    }

    public Task<bool> IsSessionActiveAsync(Guid userId, Guid sessionId, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        return _authRepository.IsSessionActiveAsync(userId, sessionId, now, ct);
    }

    private static ApiException InvalidLogin()
    {
        return ApiException.Unauthorized(ErrorCodes.InvalidCredentials, "Email or password is incorrect. Please try again.");
    }

    private static ApiException InvalidSession()
    {
        return ApiException.Unauthorized(ErrorCodes.InvalidToken, "Token is invalid or expired.");
    }



    private async Task<bool> TryRecordFailedAttemptAsync(User user, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        // If logic reaches, it means that LockedUntil is either null or in the past
        var attempts = user.LockedUntil.HasValue ? 1 : user.FailedLoginAttempts + 1;
        DateTime? lockedUntil = attempts >= _authSettings.MaxFailedLoginAttempts
            ? now.AddMinutes(_authSettings.LockoutMinutes)
            : null;

        var updatedRows = await _authRepository.UpdateLoginStateAsync(user, attempts, lockedUntil, ct);
        return updatedRows == 1;
    }

    private async Task<AuthResult?> TryCreateSessionAsync(User user, LoginRequest request, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var (session, authResult) = BuildSessionAndTokens(user, request.Platform!.Value, request.DeviceInfo, now);

        await using var transaction = await _authRepository.BeginTransactionAsync(ct);

        if (await _authRepository.UpdateLoginStateAsync(user, 0, lockedUntil: null, ct) != 1)
        {
            return null;
        }

        // User data is not changed; we can continue with creating the session

        _authRepository.AddSession(session);
        await _authRepository.SaveAsync(ct);
        await transaction.CommitAsync(ct);

        return authResult;
    }

    private (Session Session, AuthResult Result) BuildSessionAndTokens(User user, SessionPlatform platform, string deviceInfo, DateTime now)
    {
        var (refreshToken, refreshTokenHash) = _tokenService.NewRefreshToken();

        var session = new Session
        {
            UserId = user.Id,
            RefreshTokenHash = refreshTokenHash,
            Platform = platform,
            DeviceInfo = deviceInfo,
            CreatedAt = now,
            ExpiresAt = now.AddDays(_authSettings.RefreshTokenDays)
        };

        var accessToken = _tokenService.CreateAccessToken(session);

        var responseRefreshToken = platform == SessionPlatform.WEB ? null : refreshToken;
        var tokenResponse = new TokenResponse(
            AccessToken: accessToken,
            RefreshToken: responseRefreshToken,
            ExpiresIn: _authSettings.AccessTokenMinutes * 60,
            User: new UserResponse(user)
        );

        return (session, new AuthResult(tokenResponse, platform, refreshToken));
    }
}
