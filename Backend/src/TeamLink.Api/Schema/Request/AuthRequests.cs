using System.ComponentModel.DataAnnotations;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Request;

public sealed record RegisterRequest(
    [Required, StringLength(100)] string FirstName,
    [Required, StringLength(100)] string LastName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(256, MinimumLength = 8)] string Password,
    [Required] string ConfirmPassword);

public sealed record LoginRequest(
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(256)] string Password,
    [Required, EnumDataType(typeof(SessionPlatform))] SessionPlatform? Platform,
    [Required, StringLength(256)] string DeviceInfo);

public sealed record RefreshRequest([StringLength(256)] string? RefreshToken);
