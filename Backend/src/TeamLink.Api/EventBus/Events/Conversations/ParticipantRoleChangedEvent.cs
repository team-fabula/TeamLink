using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.EventBus.Events.Conversations;

// Replaces separate AdminGranted / AdminRevoked: NewRole tells which one happened.
// NotificationEventHandler maps it to ADMIN_GRANTED / ADMIN_REVOKED.
public sealed record ParticipantRoleChangedEvent(
    Guid ActorId,
    Guid ConversationId,
    IReadOnlyCollection<Guid> RecipientIds,
    Guid ParticipantId,
    ConversationParticipantRole NewRole
) : UserEvent(ActorId), IDeliverableEvent, IConversationScoped
{
    public override DomainEventType EventType => DomainEventType.ParticipantRoleChanged;
}