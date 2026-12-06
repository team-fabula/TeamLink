namespace TeamLink.Api.EventBus.Events.Conversations;

// ActorId = the admin. Recipients: remaining participants + the removed user (so their client drops the chat)
public sealed record ParticipantRemovedEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    Guid ParticipantId
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.ParticipantRemoved;
}