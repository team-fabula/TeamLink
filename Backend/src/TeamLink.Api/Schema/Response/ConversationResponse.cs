using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record ConversationResponse(
    Guid Id,
    ConversationType Type,
    string? Name,
    string? AvatarUrl,
    Guid? CreatedById,
    DateTime CreatedAt,
    DateTime? LastMessageAt,
    ConversationParticipantRole Role,
    ConversationMessagePreviewResponse? LastMessage,
    int UnreadCount
);
