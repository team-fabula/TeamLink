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
[Route("api/v{version:apiVersion}")]
[ApiVersion("1.0")]
public sealed class MessageController : ControllerBase
{
    private readonly IMessageService _messageService;

    public MessageController(IMessageService messageService)
    {
        _messageService = messageService;
    }


    [HttpPost("conversations/{conversationId:guid}/messages")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status201Created)]
    public async Task<ActionResult<MessageResponse>> Send(
        Guid conversationId, [FromBody] SendMessageRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SendAsync(userId, conversationId, request, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet("conversations/{conversationId:guid}/messages")]
    [ProducesResponseType(typeof(MessagePageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessagePageResponse>> GetHistory(
        Guid conversationId,
        [FromQuery] DateTimeOffset? before,
        [FromQuery, Range(1, 50)] int? limit,
        CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.GetHistoryAsync(userId, conversationId, before?.UtcDateTime, limit, ct);
        return Ok(result);
    }

    [HttpGet("conversations/{conversationId:guid}/messages/search")]
    [ProducesResponseType(typeof(IReadOnlyList<MessageResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<MessageResponse>>> Search(
        Guid conversationId,
        [FromQuery, Required, StringLength(200)] string q,
        CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SearchAsync(userId, conversationId, q, ct);
        return Ok(result);
    }

    [HttpGet("conversations/{conversationId:guid}/pinned")]
    [ProducesResponseType(typeof(IReadOnlyList<MessageResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<MessageResponse>>> GetPinned(Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.GetPinnedAsync(userId, conversationId, ct);
        return Ok(result);
    }


    [HttpPatch("messages/{messageId:guid}")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> Edit(
        Guid messageId, [FromBody] EditMessageRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.EditAsync(userId, messageId, request, ct);
        return Ok(result);
    }

    [HttpDelete("messages/{messageId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        await _messageService.DeleteAsync(userId, messageId, ct);
        return NoContent();
    }

    [HttpPut("messages/{messageId:guid}/reaction")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> SetReaction(
        Guid messageId, [FromBody] SetReactionRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SetReactionAsync(userId, messageId, request.ReactionType!.Value, ct);
        return Ok(result);
    }

    [HttpDelete("messages/{messageId:guid}/reaction")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> RemoveReaction(Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.RemoveReactionAsync(userId, messageId, ct);
        return Ok(result);
    }

    [HttpPut("messages/{messageId:guid}/pin")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> Pin(Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.PinAsync(userId, messageId, ct);
        return Ok(result);
    }

    [HttpDelete("messages/{messageId:guid}/pin")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> Unpin(Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.UnpinAsync(userId, messageId, ct);
        return Ok(result);
    }
}