using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Realtime;

public interface IChatClient
{
    Task ReceiveEvent(EventEnvelope e);
}
