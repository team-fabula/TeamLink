using Microsoft.AspNetCore.SignalR;
using TeamLink.Api.Common.Authentication;
using TeamLink.Api.Realtime.Service;
using Microsoft.AspNetCore.Authorization;

namespace TeamLink.Api.Realtime;

[Authorize]
public sealed class ChatHub : Hub<IChatClient>
{
    private readonly IConnectionRegistry _connectionRegistry;
    private readonly ITypingService _typingService;

    public ChatHub(IConnectionRegistry connectionRegistry, ITypingService typingService)
    {
        _connectionRegistry = connectionRegistry;
        _typingService = typingService;
    }

    public override async Task OnConnectedAsync()
    {
        var (userId, sessionId) = Context.User!.GetSessionInfo();
        _connectionRegistry.Register(Context, userId, sessionId);
        await Groups.AddToGroupAsync(Context.ConnectionId, RealtimeNames.UserGroup(userId), Context.ConnectionAborted);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (_connectionRegistry.Remove(Context.ConnectionId, out var connection))
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, RealtimeNames.UserGroup(connection.UserId));
        }

        await base.OnDisconnectedAsync(exception);
    }

    public Task Typing(Guid conversationId)
    {
        var (userId, _) = Context.User!.GetSessionInfo();
        return _typingService.ForwardAsync(userId, conversationId);
    }
}