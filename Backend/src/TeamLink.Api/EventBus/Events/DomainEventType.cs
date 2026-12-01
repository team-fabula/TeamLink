namespace TeamLink.Api.EventBus.Events;

public enum DomainEventType
{
    // Messages
    MessageSent,
    MessageEdited,
    MessageDeleted,
    ReactionChanged,
    PinChanged,
    MessagesDelivered,
    MessagesRead,

    // Conversations / groups
    ConversationCreated,
    ParticipantAdded,
    ParticipantRemoved,
    ParticipantLeft,
    ParticipantRoleChanged,

    // System-originated
    NotificationCreated,
    PresenceChanged,

    // Internal
    SessionRevoked,
    AttachmentExpired
}