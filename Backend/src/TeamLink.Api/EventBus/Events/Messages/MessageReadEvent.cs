namespace TeamLink.Api.EventBus.Events.Messages;

// Also keeps unread counters in sync on the actor's other devices.
public sealed record MessagesReadEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    Guid LastReadMessageId,
    DateTime ReadAt
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.MessagesRead;
}