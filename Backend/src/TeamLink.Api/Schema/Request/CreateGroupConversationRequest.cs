using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed record CreateGroupConversationRequest(
    [Required] string Name,
    [Required] Guid[] ParticipantIds
) : IValidatableObject
{
    public const int MaxGroupParticipants = 100;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (ParticipantIds is null)
            yield break;

        if (ParticipantIds.Contains(Guid.Empty))
            yield return new ValidationResult("Invalid participant id.", [nameof(ParticipantIds)]);

        var count = ParticipantIds.Distinct().Count();
        if (count < 1 || count >= MaxGroupParticipants)
            yield return new ValidationResult("Select between 1 and 99 other participants.", [nameof(ParticipantIds)]);
    }
}
