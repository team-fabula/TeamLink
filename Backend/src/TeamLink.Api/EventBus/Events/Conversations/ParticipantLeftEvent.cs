namespace TeamLink.Api.EventBus.Events.Conversations;

// ActorId = the user who left. Recipients: remaining participants + actor's devices.
public sealed record ParticipantLeftEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.ParticipantLeft;
}