using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed record EditMessageRequest(
    [Required, StringLength(4000)] string Content
);