namespace TeamLink.Api.EventBus.Events.Conversations;

// ActorId = who added. Recipients: existing participants + the added user.
public sealed record ParticipantAddedEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    Guid ParticipantId
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.ParticipantAdded;
}