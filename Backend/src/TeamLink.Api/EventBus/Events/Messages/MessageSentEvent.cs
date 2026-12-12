using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.EventBus.Events.Messages;

public sealed record MessageSentEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    MessageResponse Message
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.MessageSent;
}