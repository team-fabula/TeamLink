namespace TeamLink.Api.EventBus.Events.Messages;

// ActorId = the recipient whose client received the messages. Basically, it means "I received it"
public sealed record MessagesDeliveredEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    IReadOnlyCollection<Guid> MessageIds,
    DateTime DeliveredAt
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.MessagesDelivered;
}