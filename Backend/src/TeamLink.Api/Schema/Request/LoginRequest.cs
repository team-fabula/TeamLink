using System.ComponentModel.DataAnnotations;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Request;

public sealed record LoginRequest(
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(256)] string Password,
    [Required, EnumDataType(typeof(SessionPlatform))] SessionPlatform? Platform,
    [Required, StringLength(256)] string DeviceInfo
);