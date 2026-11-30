using System.ComponentModel.DataAnnotations;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Request;

public sealed record RegisterRequest(
    [Required, StringLength(100)] string FirstName,
    [Required, StringLength(100)] string LastName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(256, MinimumLength = 8)] string Password,
    [Required] string ConfirmPassword,
    
    [Required, EnumDataType(typeof(SessionPlatform))] SessionPlatform? Platform,
    [Required, StringLength(256)] string DeviceInfo
) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Password != ConfirmPassword)
        {
            yield return new ValidationResult(
                "Passwords do not match.",
                [nameof(Password), nameof(ConfirmPassword)]);
        }

        if (!Password.Any(char.IsLetter) || !Password.Any(char.IsDigit))
        {
            yield return new ValidationResult(
                "Password must contain at least one letter and one digit.",
                [nameof(Password)]);
        }
    }
}