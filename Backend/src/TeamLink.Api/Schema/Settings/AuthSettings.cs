using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Settings;

public sealed class AuthSettings
{
    [Required(AllowEmptyStrings = false)]
    public string RefreshCookieName { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    public string RefreshCookiePath { get; init; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    public string Issuer { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    [MinLength(32)]
    public string SigningKey { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int AccessTokenMinutes { get; set; }

    [Range(1, int.MaxValue)]
    public int RefreshTokenDays { get; set; }

    [Range(1, int.MaxValue)]
    public int MaxFailedLoginAttempts { get; set; }

    [Range(1, int.MaxValue)]
    public int LockoutMinutes { get; set; }

    [Range(4, 16)]
    public int PasswordWorkFactor { get; set; }
}
