using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Response;

/// <summary>Problem details returned for API errors.</summary>
public class ApiProblemDetails
{
    /// <summary>URI reference that identifies the problem type.</summary>
    [Required]
    public string? Type { get; set; } = string.Empty;

    /// <summary>Short, human-readable summary of the problem type.</summary>
    [Required]
    public string Title { get; set; } = string.Empty;

    /// <summary>HTTP status code for the response.</summary>
    [Required]
    public int Status { get; set; }

    /// <summary>Identifier for the request, useful for tracing server logs.</summary>
    [Required]
    public string TraceId { get; set; } = string.Empty;

    /// <summary>Application-specific error code.</summary>
    [Required]
    public string Code { get; set; } = string.Empty;
}

/// <summary>Problem details returned when request validation fails. Returned only when <c>VALIDATION_ERROR</c> is the error code.</summary>
public sealed class ApiValidationProblemDetails : ApiProblemDetails
{
    /// <summary>Validation errors grouped by request field.</summary>
    [Required]
    public IDictionary<string, string[]> Errors { get; set; } = new Dictionary<string, string[]>();
}
