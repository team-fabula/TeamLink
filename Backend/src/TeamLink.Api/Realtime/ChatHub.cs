using Microsoft.AspNetCore.SignalR;
using TeamLink.Api.Realtime.Service;
using TeamLink.Api.Common.Authentication;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Service;
using Microsoft.AspNetCore.Authorization;

namespace TeamLink.Api.Realtime;

[Authorize]
public sealed class ChatHub : Hub<IChatClient>
{
    private readonly IConnectionRegistry _connectionRegistry;
    private readonly IConversationService _conversationService;

    public ChatHub(IConnectionRegistry connectionRegistry, IConversationService conversationService)
    {
        _connectionRegistry = connectionRegistry;
        _conversationService = conversationService;
    }

    public static string UserGroup(Guid userId) => $"user:{userId}";

    public override async Task OnConnectedAsync()
    {
        var (userId, sessionId) = Context.User!.GetSessionInfo();
        _connectionRegistry.Register(Context, userId, sessionId);
        await Groups.AddToGroupAsync(Context.ConnectionId, UserGroup(userId), Context.ConnectionAborted);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (_connectionRegistry.Remove(Context.ConnectionId, out var connection))
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user:{connection.UserId}");
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task Typing(Guid conversationId)
    {
        var (userId, _) = Context.User!.GetSessionInfo();
        var participants = await _conversationService.GetParticipantsAsync(
            userId, conversationId, Context.ConnectionAborted);
        var groups = participants
            .Where(participant => participant.UserId != userId)
            .Select(participant => UserGroup(participant.UserId))
            .Distinct()
            .ToList();

        if (groups.Count == 0)
            return;

        var envelope = new EventEnvelope(
            EventId: Guid.NewGuid(),
            Type: "Typing",
            Version: 1,
            ConversationId: conversationId,
            OccurredAt: DateTime.UtcNow,
            Payload: new TypingPayload(userId));

        await Clients.Groups(groups).ReceiveEvent(envelope);
    }
}