using System.Collections.Concurrent;
using Microsoft.AspNetCore.SignalR;

namespace TeamLink.Api.Realtime.Service;

public sealed class ConnectionRegistry : IConnectionRegistry
{
    private sealed record Connection(Guid UserId, Guid SessionId, HubCallerContext Context);
    private readonly ConcurrentDictionary<string, Connection> _connections = new();

    public void Register(HubCallerContext context, Guid userId, Guid sessionId)
    {
        _connections[context.ConnectionId] = new Connection(userId, sessionId, context);
    }

    public bool Remove(string connectionId, out (Guid UserId, Guid SessionId) connection)
    {
        if (_connections.TryRemove(connectionId, out var registered))
        {
            connection = (registered.UserId, registered.SessionId);
            return true;
        }

        connection = default;
        return false;
    }

    public void AbortSession(Guid sessionId)
    {
        foreach (var connection in _connections.Values)
        {
            if (connection.SessionId == sessionId)
                connection.Context.Abort();
        }
    }
}