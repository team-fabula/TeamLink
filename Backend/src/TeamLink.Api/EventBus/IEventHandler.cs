using TeamLink.Api.EventBus.Events;

namespace TeamLink.Api.EventBus;

public interface IEventHandler
{
    Task HandleAsync(DomainEvent e, CancellationToken ct);
}