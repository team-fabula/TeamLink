namespace TeamLink.Api.Schema.Response;

public sealed record ConversationMessagePreviewResponse(
    string? Content,
    bool IsDeleted,
    DateTime CreatedAt
);
