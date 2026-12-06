namespace TeamLink.Api.EventBus.Events.Messages;

public sealed record MessageDeletedEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    Guid MessageId
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.MessageDeleted;
}