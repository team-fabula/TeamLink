using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record MessageSentPayload(MessageResponse Message);
public sealed record MessageEditedPayload(Guid MessageId, string Content, DateTime EditedAt);
public sealed record MessageDeletedPayload(Guid MessageId);
public sealed record ReactionChangedPayload(Guid UserId, Guid MessageId, ReactionType? Reaction);
public sealed record PinChangedPayload(Guid UserId, Guid MessageId, bool IsPinned);
public sealed record MessagesDeliveredPayload(Guid UserId, IReadOnlyCollection<Guid> MessageIds, DateTime DeliveredAt);
public sealed record MessagesReadPayload(Guid UserId, Guid LastReadMessageId, DateTime ReadAt);
public sealed record ConversationCreatedPayload(ConversationType Type, string? Name, IReadOnlyCollection<Guid> ParticipantIds);
public sealed record ParticipantChangedPayload(Guid ActorId, Guid ParticipantId);
public sealed record ParticipantRoleChangedPayload(Guid ActorId, Guid ParticipantId, ConversationParticipantRole NewRole);
public sealed record NotificationCreatedPayload(string Notification);
public sealed record PresenceChangedPayload(Guid UserId, bool IsOnline, DateTime? LastSeenAt);
public sealed record TypingPayload(Guid UserId);