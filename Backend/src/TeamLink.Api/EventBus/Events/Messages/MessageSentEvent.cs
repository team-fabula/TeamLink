namespace TeamLink.Api.EventBus.Events.Messages;

public sealed record MessageSentEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    string Message // Change string to MessageResponse once MessageResponse is implemented
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.MessageSent;
}