using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed record CreateGroupConversationRequest(
    [Required] string Name,
    [Required] Guid[] ParticipantIds
);
