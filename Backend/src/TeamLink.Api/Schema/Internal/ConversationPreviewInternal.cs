using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Internal;

public sealed record ConversationPreviewInternal(
    Guid Id,
    ConversationType Type,
    string? Name,
    string? AvatarUrl,
    Guid? CreatedById,
    DateTime CreatedAt,
    DateTime? LastMessageAt,
    ConversationParticipantRole Role,
    Guid? PrivateUserId,
    ConversationMessagePreviewInternal? LastMessage,
    int UnreadCount
);