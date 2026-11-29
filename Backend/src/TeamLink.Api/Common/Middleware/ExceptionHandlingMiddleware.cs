using TeamLink.Api.Exceptions;
using TeamLink.Api.Schema.Response;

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
            context.Response.Clear();

            if (exception is not ApiException error)
            {
                logger.LogError(
                    exception,
                    "Request {TraceId} failed with {ExceptionType}.",
                    context.TraceIdentifier,
                    exception.GetType().Name);

                context.Response.StatusCode = StatusCodes.Status500InternalServerError;
                await context.Response.WriteAsJsonAsync(new ApiErrorResponse(
                    "INTERNAL_ERROR",
                    "An unexpected error occurred."));
                return;
            }

            context.Response.StatusCode = error.Status;
            await context.Response.WriteAsJsonAsync(new ApiErrorResponse(error.Code, error.Message));
        }
    }
}
