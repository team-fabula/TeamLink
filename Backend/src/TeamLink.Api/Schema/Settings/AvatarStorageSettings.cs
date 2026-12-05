using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Settings;

public sealed class AvatarStorageSettings
{
    [Required(AllowEmptyStrings = false)]
    public string Path { get; set; } = "uploads/avatars";
}
