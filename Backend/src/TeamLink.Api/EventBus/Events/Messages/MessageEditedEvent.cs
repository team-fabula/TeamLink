namespace TeamLink.Api.EventBus.Events.Messages;

public sealed record MessageEditedEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    Guid MessageId,
    string Content,
    DateTime EditedAt
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.MessageEdited;
}