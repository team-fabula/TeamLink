using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed class UploadAvatarRequest : IValidatableObject
{
    public const int MaxFileSize = 5 * 1024 * 1024;
    public const int MaxRequestSize = MaxFileSize + 64 * 1024;

    [Required]
    public IFormFile? File { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (File is not null && (File.Length == 0 || File.Length > MaxFileSize))
        {
            yield return new ValidationResult("Avatar must be between 1 byte and 5 MB.", [nameof(File)]);
        }
    }
}
