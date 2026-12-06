namespace TeamLink.Api.EventBus.Events.Messages;

public sealed record PinChangedEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    Guid MessageId,
    bool IsPinned
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.PinChanged;
}