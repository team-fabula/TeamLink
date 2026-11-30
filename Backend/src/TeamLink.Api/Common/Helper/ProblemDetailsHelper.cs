using Microsoft.AspNetCore.Mvc;

namespace TeamLink.Api.Common.Helper;

public static class ProblemDetailsHelper
{
    public static async Task WriteProblemAsync(
        HttpContext context,
        int statusCode,
        string code,
        string detail)
    {
        var problem = new ProblemDetails
        {
            Status = statusCode,
            Title = code,
            Detail = detail,
            Instance = context.Request.Path
        };

        problem.Extensions["code"] = code;
        problem.Extensions["traceId"] = context.TraceIdentifier;

        context.Response.StatusCode = statusCode;

        await context.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: "application/problem+json");
    }
}
