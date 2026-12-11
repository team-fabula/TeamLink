using System.ComponentModel.DataAnnotations;
using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using TeamLink.Api.Common.Authentication;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Service;

namespace TeamLink.Api.Controller;

[ApiController]
[Route("api/v{version:apiVersion}/[controller]")]
[ApiVersion("1.0")]
public sealed class UserController : ControllerBase
{
    private readonly IUserService _userService;

    public UserController(IUserService userService)
    {
        _userService = userService;
    }

    /// <summary>Returns the authenticated user's profile.</summary>
    /// <response code="200">The user's profile.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The authenticated user was not found (<c>USER_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet("me")]
    [ProducesResponseType(typeof(UserProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<UserProfileResponse>> GetMe(CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _userService.GetMeAsync(userId, ct);
        return Ok(result);
    }

    /// <summary>Updates one or more fields in the authenticated user's profile.</summary>
    /// <response code="200">The updated user profile.</response>
    /// <response code="400">The request is invalid; field-level validation errors are included (<c>VALIDATION_ERROR</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The authenticated user was not found (<c>USER_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPatch("me")]
    [ProducesResponseType(typeof(UserProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<UserProfileResponse>> UpdateMe([FromBody] UpdateUserRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _userService.UpdateMeAsync(userId, request, ct);
        return Ok(result);
    }

    /// <summary>Returns a user's public profile by ID.</summary>
    /// <response code="200">The requested user's public profile.</response>
    /// <response code="404">The user was not found (<c>USER_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(PublicUserResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<PublicUserResponse>> GetUser(Guid id, CancellationToken ct)
    {
        var result = await _userService.GetUserAsync(id, ct);
        return Ok(result);
    }

    /// <summary>Searches public user profiles matching the query.</summary>
    /// <response code="200">The matching public profiles, or an empty list when there are no matches.</response>
    /// <response code="400">The query is missing, empty, or exceeds 200 characters (<c>VALIDATION_ERROR</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<PublicUserResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<IEnumerable<PublicUserResponse>>> Search(
        [FromQuery, Required, StringLength(200)] string q, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _userService.SearchAsync(userId, q, ct);
        return Ok(result);
    }
}
