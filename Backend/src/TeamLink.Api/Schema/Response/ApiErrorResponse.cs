namespace TeamLink.Api.Schema.Response;

public sealed record ApiErrorResponse(
  string Code,
  string Message,
  IDictionary<string, string[]>? Errors = null
);