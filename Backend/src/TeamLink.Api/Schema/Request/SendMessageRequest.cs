using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed record SendMessageRequest(
    [Required, StringLength(4000)] string Content
);