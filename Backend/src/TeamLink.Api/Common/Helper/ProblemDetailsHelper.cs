using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using TeamLink.Api.Exceptions;

namespace TeamLink.Api.Common.Helper;

public static class ProblemDetailsHelper
{
    public static IActionResult CreateValidationResponse(ActionContext context)
    {
        var problemDetailsFactory = context.HttpContext.RequestServices
            .GetRequiredService<ProblemDetailsFactory>();
        var problem = problemDetailsFactory.CreateValidationProblemDetails(
            context.HttpContext,
            context.ModelState);
        problem.Instance = null;
        problem.Extensions["code"] = ErrorCodes.ValidationError;

        return new BadRequestObjectResult(problem)
        {
            ContentTypes = { "application/problem+json" }
        };
    }

    public static async Task WriteProblemAsync(
        HttpContext context,
        ProblemDetailsFactory problemDetailsFactory,
        int statusCode,
        string code,
        string title)
    {
        var problem = problemDetailsFactory.CreateProblemDetails(
            context,
            statusCode,
            title: title);
        problem.Instance = null;
        problem.Extensions["code"] = code;

        context.Response.StatusCode = statusCode;

        await context.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: "application/problem+json");
    }
}
