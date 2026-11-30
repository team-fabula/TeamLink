using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public interface IAuthService
{
    Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct);
    Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct);
    Task<AuthResult> RefreshAsync(string? refreshToken, CancellationToken ct);
    Task LogoutAsync(Guid userId, Guid sessionId, CancellationToken ct);
    Task<bool> IsSessionActiveAsync(Guid userId, Guid sessionId, CancellationToken ct);
}
