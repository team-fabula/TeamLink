namespace TeamLink.Api.EventBus.Events;

public abstract record DomainEvent
{
    public Guid EventId { get; init; } = Guid.NewGuid();
    public DateTime OccurredAt { get; init; } = DateTime.UtcNow;
    public abstract DomainEventType EventType { get; }
}

/// <summary>Caused by a user action. ActorId = the user who caused it.</summary>
public abstract record UserEvent(Guid ActorId) : DomainEvent;

/// <summary>Caused by the system (background workers, other handlers). No actor.</summary>
public abstract record ApplicationEvent : DomainEvent;

/// <summary>Capability: the event must be pushed to clients (all devices of each recipient).</summary>
public interface IDeliverableEvent
{
    IReadOnlyCollection<Guid> RecipientIds { get; }
}

/// <summary>Capability: the event belongs to a specific conversation.</summary>
public interface IConversationScoped
{
    Guid ConversationId { get; }
}