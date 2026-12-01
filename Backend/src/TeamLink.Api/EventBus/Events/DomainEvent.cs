namespace TeamLink.Api.EventBus.Events;

public interface IDomainEvent
{
    Guid EventId { get; }
    DateTime OccurredAt { get; }
    DomainEventType EventType { get; }
}

public abstract record DomainEvent(DomainEventType EventType) : IDomainEvent
{
    public Guid EventId { get; init; } = Guid.NewGuid();
    public DateTime OccurredAt { get; init; } = DateTime.UtcNow;
}