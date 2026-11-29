using TeamLink.Api.Exceptions;

namespace TeamLink.Api.Common.Middleware;

public sealed class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception exception) when (!context.Response.HasStarted)
        {
            var error = exception as ApiException;
            if (error is null)
            {
                logger.LogError("Request {TraceId} failed with {ExceptionType}.",
                    context.TraceIdentifier, exception.GetType().Name);
            }

            context.Response.Clear();
            context.Response.StatusCode = error?.Status ?? StatusCodes.Status500InternalServerError;
            await context.Response.WriteAsJsonAsync(new ApiErrorResponse(
                error?.Code ?? "INTERNAL_ERROR",
                error?.Message ?? "An unexpected error occurred."));
        }
    }
}
