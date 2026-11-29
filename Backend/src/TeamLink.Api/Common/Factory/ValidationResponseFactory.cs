using Microsoft.AspNetCore.Mvc;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Common.Factory;

public static class ValidationResponseFactory
{
    public static IActionResult Create(ActionContext context)
    {
        var errors = context.ModelState
            .Where(x => x.Value?.Errors.Count > 0)
            .ToDictionary(
                kvp => kvp.Key,
                kvp => kvp.Value!.Errors.Select(e => e.ErrorMessage).ToArray()
            );

        var response = new ApiErrorResponse(
            "INVALID_REQUEST",
            "Request validation failed.",
            errors);

        return new BadRequestObjectResult(response);
    }
}
