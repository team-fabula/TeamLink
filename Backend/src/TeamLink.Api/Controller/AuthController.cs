using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamLink.Api.Common;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Service;
namespace TeamLink.Api.Controller;
[ApiController, Route("api/auth"), Authorize]
public sealed class AuthController(AuthService auth) : ControllerBase
{
    private const string CookieName = "teamlink_refresh";
    private static CookieOptions RefreshCookie => new() { HttpOnly = true, Secure = true, SameSite = SameSiteMode.Strict, Path = "/api/auth", MaxAge = TimeSpan.FromDays(30) };
    [AllowAnonymous, HttpPost("register")]
    public async Task<ActionResult<UserResponse>> Register(RegisterRequest request, CancellationToken ct) => StatusCode(201, await auth.RegisterAsync(request, ct));
    [AllowAnonymous, HttpPost("login")]
    public async Task<ActionResult<TokenResponse>> Login(LoginRequest request, CancellationToken ct) => Respond(await auth.LoginAsync(request, ct));
    [AllowAnonymous, HttpPost("refresh")]
    public async Task<ActionResult<TokenResponse>> Refresh(RefreshRequest request, CancellationToken ct)
    {
        var token = Request.Cookies[CookieName] ?? request.RefreshToken;
        if (string.IsNullOrWhiteSpace(token)) throw new ApiException(401, "INVALID_SESSION", "Session is invalid or expired.");
        return Respond(await auth.RefreshAsync(token, ct));
    }
    [HttpPost("logout")]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        await auth.LogoutAsync(Guid.Parse(User.FindFirstValue("sub")!), Guid.Parse(User.FindFirstValue("sid")!), ct);
        Response.Cookies.Delete(CookieName, RefreshCookie); return NoContent();
    }
    private ActionResult<TokenResponse> Respond((TokenResponse Response, SessionPlatform Platform, string Refresh) result)
    {
        Response.Headers.CacheControl = "no-store";
        if (result.Platform == SessionPlatform.WEB) Response.Cookies.Append(CookieName, result.Refresh, RefreshCookie);
        return Ok(result.Response);
    }
}
