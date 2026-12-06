namespace TeamLink.Api.Schema.Response;

public sealed record MessagePageResponse(
    IReadOnlyList<MessageResponse> Items,
    DateTime? NextBeforeCreatedAt,
    Guid? NextBeforeId);