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
[Route("api/v{version:apiVersion}/[controller]")]
[ApiVersion("1.0")]
public sealed class ConversationController : ControllerBase
{
    private readonly IMessageService _messageService;
    private readonly IConversationService _conversationService;

    public ConversationController(IMessageService messageService, IConversationService conversationService)
    {
        _messageService = messageService;
        _conversationService = conversationService;
    }

    // GET api/v1/Conversation
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ConversationResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IEnumerable<ConversationResponse>>> GetList(CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.GetListAsync(userId, ct);
        return Ok(result);
    }

    // POST api/v1/Conversation/private
    [HttpPost("private")]
    [ProducesResponseType(typeof(ConversationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ConversationResponse), StatusCodes.Status201Created)]
    public async Task<ActionResult<ConversationResponse>> CreatePrivate(
        [FromBody] CreatePrivateConversationRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var (result, created) = await _conversationService.CreatePrivateAsync(userId, request, ct);
        return StatusCode(created ? StatusCodes.Status201Created : StatusCodes.Status200OK, result);
    }

    // POST api/v1/Conversation/group
    [HttpPost("group")]
    [ProducesResponseType(typeof(ConversationResponse), StatusCodes.Status201Created)]
    public async Task<ActionResult<ConversationResponse>> CreateGroup(
        [FromBody] CreateGroupConversationRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.CreateGroupAsync(userId, request, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    // DELETE api/v1/Conversation/{conversationId}/participants/{userId}
    [HttpDelete("{conversationId:guid}/participants/{userId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RemoveParticipant(Guid conversationId, Guid userId, CancellationToken ct)
    {
        var (actorId, _) = User.GetSessionInfo();
        await _conversationService.RemoveParticipantAsync(actorId, conversationId, userId, ct);
        return NoContent();
    }

    // POST api/v1/Conversation/{conversationId}/leave
    [HttpPost("{conversationId:guid}/leave")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Leave(Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        await _conversationService.LeaveAsync(userId, conversationId, ct);
        return NoContent();
    }

    // PUT api/v1/Conversation/{conversationId}/participants/{userId}/role
    [HttpPut("{conversationId:guid}/participants/{userId:guid}/role")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SetParticipantRole(Guid conversationId, Guid userId,
        [FromBody] SetParticipantRoleRequest request, CancellationToken ct)
    {
        var (actorId, _) = User.GetSessionInfo();
        await _conversationService.SetParticipantRoleAsync(actorId, conversationId, userId, request.Role!.Value, ct);
        return NoContent();
    }

    // GET api/v1/Conversation/{conversationId}
    [HttpGet("{conversationId:guid}")]
    [ProducesResponseType(typeof(ConversationResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<ConversationResponse>> Get(Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.GetAsync(userId, conversationId, ct);
        return Ok(result);
    }

    // GET api/v1/Conversation/{conversationId}/participants
    [HttpGet("{conversationId:guid}/participants")]
    [ProducesResponseType(typeof(IEnumerable<ParticipantResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IEnumerable<ParticipantResponse>>> GetParticipants(
        Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.GetParticipantsAsync(userId, conversationId, ct);
        return Ok(result);
    }

    // POST api/v1/Conversation/{conversationId}/participants
    [HttpPost("{conversationId:guid}/participants")]
    [ProducesResponseType(typeof(IEnumerable<Guid>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IEnumerable<Guid>>> AddParticipants(
        Guid conversationId, [FromBody] AddParticipantsRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.AddParticipantsAsync(userId, conversationId, request, ct);
        return Ok(result);
    }

    // POST api/v1/Conversation/{conversationId}/message
    [HttpPost("{conversationId:guid}/message")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status201Created)]
    public async Task<ActionResult<MessageResponse>> Send(
        Guid conversationId, [FromBody] MessageRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SendAsync(userId, conversationId, request, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    // GET api/v1/Conversation/{conversationId}/message?before=...&beforeId=...&limit=...
    [HttpGet("{conversationId:guid}/message")]
    [ProducesResponseType(typeof(MessagePageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessagePageResponse>> GetHistory(
        Guid conversationId,
        [FromQuery] DateTimeOffset? before,
        [FromQuery] Guid? beforeId,
        [FromQuery, Range(1, 50)] int? limit,
        CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.GetHistoryAsync(
            userId, conversationId, before?.UtcDateTime, beforeId, limit, ct);
        return Ok(result);
    }

    // GET api/v1/Conversation/{conversationId}/message/search?q=...
    [HttpGet("{conversationId:guid}/message/search")]
    [ProducesResponseType(typeof(IEnumerable<ShortMessageResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IEnumerable<ShortMessageResponse>>> Search(
        Guid conversationId,
        [FromQuery, Required, StringLength(200)] string q,
        CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SearchAsync(userId, conversationId, q, ct);
        return Ok(result);
    }

    // GET api/v1/Conversation/{conversationId}/message/pinned
    [HttpGet("{conversationId:guid}/message/pinned")]
    [ProducesResponseType(typeof(IEnumerable<ShortMessageResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IEnumerable<ShortMessageResponse>>> GetPinned(
        Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.GetPinnedAsync(userId, conversationId, ct);
        return Ok(result);
    }

    // PATCH api/v1/Conversation/{conversationId}/message/{messageId}
    [HttpPatch("{conversationId:guid}/message/{messageId:guid}")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> Edit(
        Guid conversationId, Guid messageId, [FromBody] MessageRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.EditAsync(userId, conversationId, messageId, request, ct);
        return Ok(result);
    }

    // DELETE api/v1/Conversation/{conversationId}/message/{messageId}
    [HttpDelete("{conversationId:guid}/message/{messageId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        await _messageService.DeleteAsync(userId, conversationId, messageId, ct);
        return NoContent();
    }

    // PUT api/v1/Conversation/{conversationId}/message/{messageId}/reaction
    [HttpPut("{conversationId:guid}/message/{messageId:guid}/reaction")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> SetReaction(
        Guid conversationId, Guid messageId, [FromBody] SetReactionRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SetReactionAsync(
            userId, conversationId, messageId, request.ReactionType!.Value, ct);
        return Ok(result);
    }

    // DELETE api/v1/Conversation/{conversationId}/message/{messageId}/reaction
    [HttpDelete("{conversationId:guid}/message/{messageId:guid}/reaction")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> RemoveReaction(
        Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.RemoveReactionAsync(userId, conversationId, messageId, ct);
        return Ok(result);
    }

    // PUT api/v1/Conversation/{conversationId}/message/{messageId}/pin
    [HttpPut("{conversationId:guid}/message/{messageId:guid}/pin")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> Pin(
        Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.PinAsync(userId, conversationId, messageId, ct);
        return Ok(result);
    }

    // DELETE api/v1/Conversation/{conversationId}/message/{messageId}/pin
    [HttpDelete("{conversationId:guid}/message/{messageId:guid}/pin")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<MessageResponse>> Unpin(
        Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.UnpinAsync(userId, conversationId, messageId, ct);
        return Ok(result);
    }
}