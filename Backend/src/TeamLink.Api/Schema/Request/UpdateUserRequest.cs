using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed record UpdateUserRequest(
    [StringLength(100, MinimumLength = 1)] string? FirstName,
    [StringLength(100, MinimumLength = 1)] string? LastName,
    [StringLength(500)] string? Bio
) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (FirstName is null && LastName is null && Bio is null)
        {
            yield return new ValidationResult("At least one profile field must be provided.");
        }

        if (FirstName is not null && string.IsNullOrWhiteSpace(FirstName))
        {
            yield return new ValidationResult("First name must not be empty.", [nameof(FirstName)]);
        }

        if (LastName is not null && string.IsNullOrWhiteSpace(LastName))
        {
            yield return new ValidationResult("Last name must not be empty.", [nameof(LastName)]);
        }
    }
}
