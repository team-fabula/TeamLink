using System.ComponentModel.DataAnnotations;
using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamLink.Api.Common.Authentication;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Service;

namespace TeamLink.Api.Controller;

[ApiController]
[Authorize]
[Route("api/v{version:apiVersion}/users")]
[ApiVersion("1.0")]
public sealed class UserController : ControllerBase
{
    private readonly IUserService _userService;

    public UserController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet("me")]
    [ProducesResponseType(typeof(UserProfileResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<UserProfileResponse>> GetMe(CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _userService.GetMeAsync(userId, ct);
        return Ok(result);
    }

    [HttpPatch("me")]
    [ProducesResponseType(typeof(UserProfileResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<UserProfileResponse>> UpdateMe([FromBody] UpdateUserRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _userService.UpdateMeAsync(userId, request, ct);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(PublicUserResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublicUserResponse>> GetUser(Guid id, CancellationToken ct)
    {
        var result = await _userService.GetUserAsync(id, ct);
        return Ok(result);
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<PublicUserResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<PublicUserResponse>>> Search(
        [FromQuery, Required, StringLength(200)] string q, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _userService.SearchAsync(userId, q, ct);
        return Ok(result);
    }
}
