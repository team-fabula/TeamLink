using Microsoft.AspNetCore.SignalR;
using TeamLink.Api.EventBus;
using TeamLink.Api.EventBus.Events;

namespace TeamLink.Api.Realtime;

public sealed class ChatEventHandler : IEventHandler
{
    private readonly IHubContext<ChatHub> _hubContext;
    private readonly ILogger<ChatEventHandler> _logger;

    public ChatEventHandler(IHubContext<ChatHub> hubContext, ILogger<ChatEventHandler> logger)
    {
        _hubContext = hubContext;
        _logger = logger;
    }

    public async Task HandleAsync(DomainEvent e, CancellationToken ct)
    {

    }
}