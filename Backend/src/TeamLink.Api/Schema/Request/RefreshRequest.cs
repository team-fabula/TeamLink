using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed record RefreshRequest(
    [StringLength(256)] string? RefreshToken
);