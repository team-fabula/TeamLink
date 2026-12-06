using TeamLink.Api.EventBus.Events;

namespace TeamLink.Api.EventBus;

public interface IEventBus
{
    /// <summary>Services must publish events here.</summary>
    ValueTask PublishAsync(DomainEvent e, CancellationToken ct = default);
}