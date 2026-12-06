using Microsoft.AspNetCore.Mvc;
using TeamLink.Api.Common.Helper;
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

            logger.LogError(
                exception,
                "Request {TraceId} failed with {ExceptionType}.",
                context.TraceIdentifier,
                exception.GetType().Name);

            await ProblemDetailsHelper.WriteProblemAsync(
                context,
                StatusCodes.Status500InternalServerError,
                ErrorCodes.InternalError,
                "An unexpected error occurred.");
        }
    }

    private static ProblemDetails CreateApiProblemDetails(HttpContext context, ApiException error)
    {
        var problem = new ProblemDetails
        {
            Status = error.Status,
            Title = error.Code,
            Detail = error.Message,
            Instance = context.Request.Path
        };

        problem.Extensions["code"] = error.Code;
        problem.Extensions["traceId"] = context.TraceIdentifier;

        return problem;
    }

    private ProblemDetails CreateInternalErrorProblemDetails(HttpContext context, Exception exception)
    {
        logger.LogError(
            exception,
            "Request {TraceId} failed with {ExceptionType}.",
            context.TraceIdentifier,
            exception.GetType().Name);

        var problem = new ProblemDetails
        {
            Status = StatusCodes.Status500InternalServerError,
            Title = "INTERNAL_ERROR",
            Detail = "An unexpected error occurred.",
            Instance = context.Request.Path
        };

        problem.Extensions["code"] = "INTERNAL_ERROR";
        problem.Extensions["traceId"] = context.TraceIdentifier;

        return problem;
    }
}
