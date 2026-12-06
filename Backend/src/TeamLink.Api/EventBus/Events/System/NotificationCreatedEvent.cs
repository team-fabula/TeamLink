namespace TeamLink.Api.EventBus.Events.System;

// Published by NotificationEventHandler after it saved a Notification row
public sealed record NotificationCreatedEvent(
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds, // the single notified user
    string Notification //Change string to NotificationResponse once NotificationResponse is implemented
) : ApplicationEvent, IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.NotificationCreated;
}