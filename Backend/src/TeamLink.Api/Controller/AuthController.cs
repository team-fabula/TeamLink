using System.Security.Claims;
using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using TeamLink.Api.Common.Authentication;
using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Service;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Controller;

[ApiController]
[Route("api/v{version:apiVersion}/[controller]")]
[ApiVersion("1.0")]
public sealed class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IOptions<AuthSettings> _options;
    private readonly ICookieService _cookieService;

    public AuthController(IAuthService authService, ICookieService cookieService, IOptions<AuthSettings> options)
    {
        _authService = authService;
        _options = options;
        _cookieService = cookieService;
    }

    [AllowAnonymous]
    [HttpPost("register")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<TokenResponse>> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        var result = await _authService.RegisterAsync(request, ct);
        return RespondWithAuthResult(result);
    }

    [AllowAnonymous]
    [HttpPost("login")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<TokenResponse>> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        var result = await _authService.LoginAsync(request, ct);
        return RespondWithAuthResult(result);
    }

    [AllowAnonymous]
    [HttpPost("refresh")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<TokenResponse>> Refresh(CancellationToken ct, [FromBody] RefreshRequest? request = null)
    {
        var refreshToken = _cookieService.GetRefreshToken(Request) ?? request?.RefreshToken;
        var result = await _authService.RefreshAsync(refreshToken, ct);
        return RespondWithAuthResult(result);
    }

    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        var (userId, sessionId) = User.GetSessionInfo();

        await _authService.LogoutAsync(userId, sessionId, ct);

        _cookieService.ClearRefreshToken(Response);
        return NoContent();
    }

    private ActionResult<TokenResponse> RespondWithAuthResult(AuthResult result)
    {
        Response.Headers.CacheControl = "no-store";
        if (result.Platform == SessionPlatform.WEB)
        {
            _cookieService.SetRefreshToken(Response, result.RefreshToken);
        }

        return Ok(result.Response);
    }
}
