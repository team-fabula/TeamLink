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

    /// <summary>Returns the authenticated user's conversations.</summary>
    /// <response code="200">The user's conversations.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ConversationResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<IEnumerable<ConversationResponse>>> GetList(CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.GetListAsync(userId, ct);
        return Ok(result);
    }

    /// <summary>Creates a private conversation, or returns the existing one.</summary>
    /// <response code="200">The private conversation already existed.</response>
    /// <response code="201">A new private conversation was created.</response>
    /// <response code="400">The request is invalid or the user cannot start a conversation with themselves (<c>VALIDATION_ERROR</c> or <c>SELF_REFERENCE_NOT_ALLOWED</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The requested user was not found (<c>USER_NOT_FOUND</c>).</response>
    /// <response code="409">The conversation changed during creation (<c>CONCURRENT_UPDATE</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPost("private")]
    [ProducesResponseType(typeof(ConversationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ConversationResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<ConversationResponse>> CreatePrivate(
        [FromBody] CreatePrivateConversationRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var (result, created) = await _conversationService.CreatePrivateAsync(userId, request, ct);
        return StatusCode(created ? StatusCodes.Status201Created : StatusCodes.Status200OK, result);
    }

    /// <summary>Creates a group conversation with the authenticated user as its administrator.</summary>
    /// <response code="201">The new group conversation.</response>
    /// <response code="400">The request is invalid or includes the creator as a participant (<c>VALIDATION_ERROR</c> or <c>SELF_REFERENCE_NOT_ALLOWED</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">One or more requested participants were not found (<c>USER_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPost("group")]
    [ProducesResponseType(typeof(ConversationResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<ConversationResponse>> CreateGroup(
        [FromBody] CreateGroupConversationRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.CreateGroupAsync(userId, request, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    /// <summary>Removes an active participant from a group conversation.</summary>
    /// <response code="204">The participant was removed.</response>
    /// <response code="400">The operation is invalid for this conversation or attempts to remove the acting user (<c>CONVERSATION_NOT_GROUP</c> or <c>SELF_REFERENCE_NOT_ALLOWED</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="403">Only group administrators can remove participants (<c>FORBIDDEN</c>).</response>
    /// <response code="404">The conversation or active participant was not found (<c>CONVERSATION_NOT_FOUND</c> or <c>PARTICIPANT_NOT_FOUND</c>).</response>
    /// <response code="409">The conversation changed during the operation (<c>CONCURRENT_UPDATE</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpDelete("{conversationId:guid}/participants/{userId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status403Forbidden, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<IActionResult> RemoveParticipant(Guid conversationId, Guid userId, CancellationToken ct)
    {
        var (actorId, _) = User.GetSessionInfo();
        await _conversationService.RemoveParticipantAsync(actorId, conversationId, userId, ct);
        return NoContent();
    }

    /// <summary>Leaves a group conversation.</summary>
    /// <response code="204">The authenticated user left the conversation.</response>
    /// <response code="400">Leaving is only available for group conversations (<c>CONVERSATION_NOT_GROUP</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation or active membership was not found (<c>CONVERSATION_NOT_FOUND</c>).</response>
    /// <response code="409">The conversation changed during the operation (<c>CONCURRENT_UPDATE</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPost("{conversationId:guid}/leave")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<IActionResult> Leave(Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        await _conversationService.LeaveAsync(userId, conversationId, ct);
        return NoContent();
    }

    /// <summary>Changes an active group participant's role.</summary>
    /// <response code="204">The participant's role was updated, or was already set to the requested role.</response>
    /// <response code="400">The request or conversation type is invalid (<c>VALIDATION_ERROR</c> or <c>CONVERSATION_NOT_GROUP</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="403">Only group administrators can change roles (<c>FORBIDDEN</c>).</response>
    /// <response code="404">The conversation or active participant was not found (<c>CONVERSATION_NOT_FOUND</c> or <c>PARTICIPANT_NOT_FOUND</c>).</response>
    /// <response code="409">The last administrator cannot be demoted, or the conversation changed (<c>LAST_ADMIN_REQUIRED</c> or <c>CONCURRENT_UPDATE</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPut("{conversationId:guid}/participants/{userId:guid}/role")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status403Forbidden, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<IActionResult> SetParticipantRole(Guid conversationId, Guid userId,
        [FromBody] SetParticipantRoleRequest request, CancellationToken ct)
    {
        var (actorId, _) = User.GetSessionInfo();
        await _conversationService.SetParticipantRoleAsync(actorId, conversationId, userId, request.Role!.Value, ct);
        return NoContent();
    }

    /// <summary>Returns a conversation the authenticated user participates in.</summary>
    /// <response code="200">The conversation details.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation was not found or is not accessible, or its private user was not found (<c>CONVERSATION_NOT_FOUND</c> or <c>USER_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet("{conversationId:guid}")]
    [ProducesResponseType(typeof(ConversationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<ConversationResponse>> Get(Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.GetAsync(userId, conversationId, ct);
        return Ok(result);
    }

    /// <summary>Returns the active participants in a conversation.</summary>
    /// <response code="200">The conversation's active participants.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation was not found or is not accessible (<c>CONVERSATION_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet("{conversationId:guid}/participants")]
    [ProducesResponseType(typeof(IEnumerable<ParticipantResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<IEnumerable<ParticipantResponse>>> GetParticipants(
        Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.GetParticipantsAsync(userId, conversationId, ct);
        return Ok(result);
    }

    /// <summary>Adds participants to a group conversation.</summary>
    /// <response code="200">The IDs of participants added; an empty list means no participants were added.</response>
    /// <response code="400">The request is invalid or the conversation is not a group (<c>VALIDATION_ERROR</c> or <c>CONVERSATION_NOT_GROUP</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation or one or more requested users were not found (<c>CONVERSATION_NOT_FOUND</c> or <c>USER_NOT_FOUND</c>).</response>
    /// <response code="409">The conversation changed while participants were added (<c>CONCURRENT_UPDATE</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPost("{conversationId:guid}/participants")]
    [ProducesResponseType(typeof(IEnumerable<Guid>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<IEnumerable<Guid>>> AddParticipants(
        Guid conversationId, [FromBody] AddParticipantsRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _conversationService.AddParticipantsAsync(userId, conversationId, request, ct);
        return Ok(result);
    }
    
    /// <summary>Marks a conversation as read up to a message, or up to the latest visible message when none is given.</summary>
    /// <response code="204">The read position was recorded, or was already at or past the requested message.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation, or the requested message, was not found or is not accessible (<c>CONVERSATION_NOT_FOUND</c> or <c>MESSAGE_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPut("{conversationId:guid}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<IActionResult> MarkRead(
        Guid conversationId, [FromBody] MarkReadRequest? request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        await _conversationService.MarkReadAsync(userId, conversationId, request?.MessageId, ct);
        return NoContent();
    }

    /// <summary>Sends a message to a conversation.</summary>
    /// <response code="201">The newly created message.</response>
    /// <response code="400">The message request is invalid (<c>VALIDATION_ERROR</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation or active membership was not found (<c>CONVERSATION_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPost("{conversationId:guid}/message")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<MessageResponse>> Send(
        Guid conversationId, [FromBody] MessageRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SendAsync(userId, conversationId, request, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    /// <summary>Returns a page of message history visible to the authenticated user.</summary>
    /// <param name="conversationId">ID of the conversation whose history is requested.</param>
    /// <param name="before">Optional exclusive timestamp cursor; pair with <paramref name="beforeId"/> to disambiguate messages with the same timestamp.</param>
    /// <param name="beforeId">Optional message ID cursor used with <paramref name="before"/>; ignored when <paramref name="before"/> is omitted.</param>
    /// <param name="limit">Optional page size from 1 to 50. Defaults to 50.</param>
    /// <param name="ct">Cancellation token for the request.</param>
    /// <response code="200">The messages and cursor values for fetching the next page.</response>
    /// <response code="400">A query parameter is invalid, or the limit is outside the allowed range of 1 to 50 (<c>VALIDATION_ERROR</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation or active membership was not found (<c>CONVERSATION_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet("{conversationId:guid}/message")]
    [ProducesResponseType(typeof(MessagePageResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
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

    /// <summary>Searches visible messages in a conversation.</summary>
    /// <param name="conversationId">ID of the conversation to search.</param>
    /// <param name="q">Required search text of 1 to 200 characters; matches message content case-insensitively.</param>
    /// <param name="ct">Cancellation token for the request.</param>
    /// <response code="200">The matching messages, or an empty list when there are no matches.</response>
    /// <response code="400">The query is missing, empty, or exceeds 200 characters (<c>VALIDATION_ERROR</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation or active membership was not found (<c>CONVERSATION_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet("{conversationId:guid}/message/search")]
    [ProducesResponseType(typeof(IEnumerable<ShortMessageResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<IEnumerable<ShortMessageResponse>>> Search(
        Guid conversationId,
        [FromQuery, Required, StringLength(200)] string q,
        CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SearchAsync(userId, conversationId, q, ct);
        return Ok(result);
    }

    /// <summary>Returns pinned messages visible to the authenticated user.</summary>
    /// <response code="200">The pinned messages, or an empty list when there are none.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The conversation or active membership was not found (<c>CONVERSATION_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpGet("{conversationId:guid}/message/pinned")]
    [ProducesResponseType(typeof(IEnumerable<ShortMessageResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<IEnumerable<ShortMessageResponse>>> GetPinned(
        Guid conversationId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.GetPinnedAsync(userId, conversationId, ct);
        return Ok(result);
    }

    /// <summary>Edits a message authored by the authenticated user.</summary>
    /// <response code="200">The updated message.</response>
    /// <response code="400">The request is invalid or the message has been deleted (<c>VALIDATION_ERROR</c> or <c>MESSAGE_DELETED</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="403">Only the message author can edit it (<c>FORBIDDEN</c>).</response>
    /// <response code="404">The message was not found or is not visible (<c>MESSAGE_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPatch("{conversationId:guid}/message/{messageId:guid}")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status403Forbidden, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<MessageResponse>> Edit(
        Guid conversationId, Guid messageId, [FromBody] MessageRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.EditAsync(userId, conversationId, messageId, request, ct);
        return Ok(result);
    }

    /// <summary>Deletes a message authored by the authenticated user.</summary>
    /// <response code="204">The message was deleted, or had already been deleted.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="403">Only the message author can delete it (<c>FORBIDDEN</c>).</response>
    /// <response code="404">The message was not found or is not visible (<c>MESSAGE_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpDelete("{conversationId:guid}/message/{messageId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status403Forbidden, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<IActionResult> Delete(Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        await _messageService.DeleteAsync(userId, conversationId, messageId, ct);
        return NoContent();
    }

    /// <summary>Sets or updates the authenticated user's reaction to a message.</summary>
    /// <response code="200">The message with its updated reaction.</response>
    /// <response code="400">The request is invalid or the message has been deleted (<c>VALIDATION_ERROR</c> or <c>MESSAGE_DELETED</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The message was not found or is not visible (<c>MESSAGE_NOT_FOUND</c>).</response>
    /// <response code="409">The message changed during the operation (<c>CONCURRENT_UPDATE</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPut("{conversationId:guid}/message/{messageId:guid}/reaction")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<MessageResponse>> SetReaction(
        Guid conversationId, Guid messageId, [FromBody] SetReactionRequest request, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.SetReactionAsync(
            userId, conversationId, messageId, request.ReactionType!.Value, ct);
        return Ok(result);
    }

    /// <summary>Removes the authenticated user's reaction from a message.</summary>
    /// <response code="200">The message after the reaction was removed, if present.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The message was not found or is not visible (<c>MESSAGE_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpDelete("{conversationId:guid}/message/{messageId:guid}/reaction")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<MessageResponse>> RemoveReaction(
        Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.RemoveReactionAsync(userId, conversationId, messageId, ct);
        return Ok(result);
    }

    /// <summary>Pins a message in its conversation.</summary>
    /// <response code="200">The message, marked as pinned.</response>
    /// <response code="400">The message has been deleted (<c>MESSAGE_DELETED</c>).</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The message was not found or is not visible (<c>MESSAGE_NOT_FOUND</c>).</response>
    /// <response code="409">The message changed during the operation (<c>CONCURRENT_UPDATE</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpPut("{conversationId:guid}/message/{messageId:guid}/pin")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<MessageResponse>> Pin(
        Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.PinAsync(userId, conversationId, messageId, ct);
        return Ok(result);
    }

    /// <summary>Removes a message's pin from its conversation.</summary>
    /// <response code="200">The message after its pin was removed, if present.</response>
    /// <response code="401">Authentication is missing or invalid (<c>UNAUTHORIZED</c> or <c>INVALID_TOKEN</c>).</response>
    /// <response code="404">The message was not found or is not visible (<c>MESSAGE_NOT_FOUND</c>).</response>
    /// <response code="500">An unexpected server error occurred (<c>INTERNAL_ERROR</c>).</response>
    [HttpDelete("{conversationId:guid}/message/{messageId:guid}/pin")]
    [ProducesResponseType(typeof(MessageResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType(typeof(ApiProblemDetails), StatusCodes.Status500InternalServerError, "application/problem+json")]
    public async Task<ActionResult<MessageResponse>> Unpin(
        Guid conversationId, Guid messageId, CancellationToken ct)
    {
        var (userId, _) = User.GetSessionInfo();
        var result = await _messageService.UnpinAsync(userId, conversationId, messageId, ct);
        return Ok(result);
    }
}