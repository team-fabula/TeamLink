using System.Threading.Channels;
using TeamLink.Api.EventBus.Events;

namespace TeamLink.Api.EventBus;

public sealed class ChannelEventBus : BackgroundService, IEventBus
{
    private readonly Channel<DomainEvent> _channel;
    private readonly IServiceScopeFactory _serviceFactory;
    private readonly ILogger<ChannelEventBus> _logger;

    public ChannelEventBus(IServiceScopeFactory serviceFactory, ILogger<ChannelEventBus> logger)
    {
        _serviceFactory = serviceFactory;
        _logger = logger;
        _channel = Channel.CreateBounded<DomainEvent>(new BoundedChannelOptions(1000)
        {
            FullMode = BoundedChannelFullMode.Wait,
            SingleReader = true
        });
    }

    public ValueTask PublishAsync(DomainEvent e, CancellationToken ct = default) => _channel.Writer.WriteAsync(e, ct);

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try
        {
            await foreach (var domainEvent in _channel.Reader.ReadAllAsync(ct))
            {
                await using var scope = _serviceFactory.CreateAsyncScope();
                var handlers = scope.ServiceProvider.GetServices<IEventHandler>();

                foreach (var handler in handlers)
                {
                    try
                    {
                        await handler.HandleAsync(domainEvent, ct);
                    }
                    catch (OperationCanceledException) when (ct.IsCancellationRequested)
                    {
                        return;
                    }
                    catch (Exception exception)
                    {
                        _logger.LogError(
                            exception,
                            "Event handler {HandlerType} failed for {EventType} ({EventId}).",
                            handler.GetType().Name,
                            domainEvent.EventType.ToString(),
                            domainEvent.EventId);
                    }
                }
            }
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { }
    }
}