using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed record AddParticipantsRequest(
    [property: Required, MinLength(1), MaxLength(50)] Guid[] ParticipantIds);