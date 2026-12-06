namespace TeamLink.Api.Schema.Response;

public sealed record EventEnvelope(
    Guid EventId,
    string Type,
    int Version,
    Guid? ConversationId,
    DateTime OccurredAt,
    object Payload
);
