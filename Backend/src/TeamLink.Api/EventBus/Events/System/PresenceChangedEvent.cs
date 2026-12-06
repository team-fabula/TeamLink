namespace TeamLink.Api.EventBus.Events.System;

// Published by PresenceService (first connection opened / last one closed).
// Recipients: users who share a conversation with UserId.
public sealed record PresenceChangedEvent(
    Guid UserId,
    bool IsOnline,
    DateTime? LastSeenAt,
    IReadOnlyCollection<Guid> RecipientIds
) : ApplicationEvent, IDeliverableEvent
{
    public override DomainEventType EventType => DomainEventType.PresenceChanged;
}