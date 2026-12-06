using TeamLink.Api.Common.Helper;
using TeamLink.Api.Exceptions;

namespace TeamLink.Api.Common.Middleware;

public sealed class ExceptionHandlingMiddleware(
    RequestDelegate next,
    ILogger<ExceptionHandlingMiddleware> logger,
    IHostEnvironment environment)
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

            if (exception is ApiException apiEx)
            {
                await ProblemDetailsHelper.WriteProblemAsync(
                    context,
                    apiEx.Status,
                    apiEx.Code,
                    apiEx.Message);
                return;
            }

            using (RequestLoggingScopeMiddleware.BeginScope(logger, context, environment))
            {
                logger.LogError(
                    exception,
                    "Unhandled exception while processing request ({ExceptionType}).",
                    exception.GetType().Name);
            }

            await ProblemDetailsHelper.WriteProblemAsync(
                context,
                StatusCodes.Status500InternalServerError,
                ErrorCodes.InternalError,
                "An unexpected error occurred.");
        }
    }
}
