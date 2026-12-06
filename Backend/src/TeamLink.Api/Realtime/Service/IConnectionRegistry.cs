using Microsoft.AspNetCore.SignalR;

namespace TeamLink.Api.Realtime.Service;

public interface IConnectionRegistry
{
    void Register(HubCallerContext context, Guid userId, Guid sessionId);
    bool Remove(string connectionId, out (Guid UserId, Guid SessionId) connection);
    void AbortSession(Guid sessionId);
}