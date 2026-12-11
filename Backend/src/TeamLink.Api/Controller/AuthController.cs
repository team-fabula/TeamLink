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

    /// <summary>Registers a new user and creates an authenticated session.</summary>
    /// <response code="200">The access token and user details, plus a refresh token for non-web platforms.</response>
    /// <response code="400">The request is invalid; field-level validation errors are included (<c>VALIDATION_ERROR</c>).</response>
    /// <response code="409">The email is already registered (<c>EMAIL_EXISTS</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [AllowAnonymous]
    [HttpPost("register")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<TokenResponse>> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        var result = await _authService.RegisterAsync(request, ct);
        return RespondWithAuthResult(result);
    }

    /// <summary>Authenticates a user and creates a session.</summary>
    /// <response code="200">The access token and user details, plus a refresh token for non-web platforms.</response>
    /// <response code="400">The request is invalid; field-level validation errors are included (<c>VALIDATION_ERROR</c>).</response>
    /// <response code="401">The credentials are invalid or the account is locked (<c>INVALID_CREDENTIALS</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [AllowAnonymous]
    [HttpPost("login")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<TokenResponse>> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        var result = await _authService.LoginAsync(request, ct);
        return RespondWithAuthResult(result);
    }

    /// <summary>Rotates the current refresh token and issues a new access token.</summary>
    /// <response code="200">The refreshed access token and user details, plus a refresh token for non-web platforms.</response>
    /// <response code="400">The request is invalid; field-level validation errors are included (<c>VALIDATION_ERROR</c>).</response>
    /// <response code="401">The refresh token is missing, invalid, expired, or revoked (<c>INVALID_TOKEN</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [AllowAnonymous]
    [HttpPost("refresh")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<TokenResponse>> Refresh(CancellationToken ct, [FromBody] RefreshRequest? request = null)
    {
        var refreshToken = _cookieService.GetRefreshToken(Request) ?? request?.RefreshToken;
        var result = await _authService.RefreshAsync(refreshToken, ct);
        return RespondWithAuthResult(result);
    }

    /// <summary>Ends the current session and clears the refresh-token cookie.</summary>
    /// <response code="204">The session was ended.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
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
