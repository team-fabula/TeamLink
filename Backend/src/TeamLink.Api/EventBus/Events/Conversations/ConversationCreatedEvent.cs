using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.EventBus.Events.Conversations;

// Recipients: all participants (including the creator's other devices)
public sealed record ConversationCreatedEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    ConversationType ConversationType,
    string? Name, // groups only
    IReadOnlyCollection<Guid> ParticipantIds
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.ConversationCreated;
}