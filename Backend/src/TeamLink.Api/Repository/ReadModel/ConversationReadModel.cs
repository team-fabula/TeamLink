using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Repository.ReadModel;

public sealed record ConversationReadModel(
    Guid Id,
    ConversationType Type,
    string? Name,
    string? AvatarUrl,
    Guid? CreatedById,
    DateTime CreatedAt,
    DateTime? LastMessageAt,
    ConversationParticipantRole Role,
    Guid? PrivateUserId,
    ConversationMessagePreviewReadModel? LastMessage,
    int UnreadCount
);

public sealed record ConversationMessagePreviewReadModel(
    string? Content,
    bool IsDeleted,
    DateTime CreatedAt
);
