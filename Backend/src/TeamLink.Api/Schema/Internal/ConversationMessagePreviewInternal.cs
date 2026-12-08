namespace TeamLink.Api.Schema.Internal;

public sealed record ConversationMessagePreviewInternal(
    string? Content,
    bool IsDeleted,
    DateTime CreatedAt
);