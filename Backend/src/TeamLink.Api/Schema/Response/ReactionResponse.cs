using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record ReactionResponse(Guid? UserId, ReactionType ReactionType);