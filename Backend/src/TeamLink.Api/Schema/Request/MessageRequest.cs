using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Request;

public sealed record MessageRequest(
    [Required, StringLength(MessageRequest.MaxContentLength)] string Content
)
{
    public const int MaxContentLength = 4000;
}