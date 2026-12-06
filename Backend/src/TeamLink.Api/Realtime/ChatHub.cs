using Microsoft.AspNetCore.SignalR;
using TeamLink.Api.Realtime.Service;
using TeamLink.Api.Common.Authentication;
using Microsoft.AspNetCore.Authorization;

namespace TeamLink.Api.Realtime;

[Authorize]
public sealed class ChatHub : Hub<IChatClient>
{
    private readonly IConnectionRegistry _connectionRegistry;

    public ChatHub(IConnectionRegistry connectionRegistry)
    {
        _connectionRegistry = connectionRegistry;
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

    public Task Typing(Guid conversationId)
    {
        var (userId, _) = Context.User!.GetSessionInfo();
        // TODO: Typing indicator logic to be implemented.
        return Task.CompletedTask;
    }
}