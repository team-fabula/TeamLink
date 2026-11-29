using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using TeamLink.Api.Exceptions;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Service;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Controller;

[ApiController]
[Route("api/auth")]
[Authorize]
public sealed class AuthController(AuthService auth, IOptions<AuthSettings> options) : ControllerBase
{
    private string CookieName => options.Value.RefreshCookieName;

    private CookieOptions RefreshCookie => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = "/api/auth",
        MaxAge = TimeSpan.FromDays(options.Value.RefreshTokenDays)
    };

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<UserResponse>> Register(RegisterRequest request, CancellationToken ct)
    {
        return StatusCode(201, await auth.RegisterAsync(request, ct));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<TokenResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        return Respond(await auth.LoginAsync(request, ct));
    }

    [AllowAnonymous]
    [HttpPost("refresh")]
    public async Task<ActionResult<TokenResponse>> Refresh(RefreshRequest request, CancellationToken ct)
    {
        var token = Request.Cookies[CookieName] ?? request.RefreshToken;
        if (string.IsNullOrWhiteSpace(token))
        {
            throw new ApiException(401, "INVALID_SESSION", "Session is invalid or expired.");
        }

        return Respond(await auth.RefreshAsync(token, ct));
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        await auth.LogoutAsync(Guid.Parse(User.FindFirstValue("sub")!),
            Guid.Parse(User.FindFirstValue("sid")!), ct);

        Response.Cookies.Delete(CookieName, RefreshCookie);
        return NoContent();
    }

    private ActionResult<TokenResponse> Respond((TokenResponse Response, SessionPlatform Platform, string Refresh) result)
    {
        Response.Headers.CacheControl = "no-store";
        if (result.Platform == SessionPlatform.WEB)
        {
            Response.Cookies.Append(CookieName, result.Refresh, RefreshCookie);
        }

        return Ok(result.Response);
    }
}
