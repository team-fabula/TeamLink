using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.EventBus.Events.Messages;

public sealed record ReactionChangedEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    Guid MessageId,
    ReactionType? Reaction //Reaction == null means the actor removed their reaction.
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.ReactionChanged;
}