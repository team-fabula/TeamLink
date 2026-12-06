using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record ConversationMessagePreviewResponse(
    Guid Id,
    Guid? SenderId,
    MessageType Type,
    string? Content,
    bool IsDeleted,
    DateTime CreatedAt
);
