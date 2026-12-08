using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.Extensions.Hosting;

namespace TeamLink.Api.Common.Middleware;

public sealed class RequestLoggingScopeMiddleware(
    RequestDelegate next,
    ILogger<RequestLoggingScopeMiddleware> logger,
    IHostEnvironment environment)
{
    public async Task InvokeAsync(HttpContext context)
    {
        using (BeginScope(logger, context, environment))
        {
            await next(context);
        }
    }

    public static IDisposable? BeginScope(ILogger logger, HttpContext context, IHostEnvironment environment)
    {
        var scope = new Dictionary<string, object?>
        {
            ["RequestId"] = context.TraceIdentifier
        };

        if (environment.IsDevelopment() && context.User.Identity?.IsAuthenticated == true)
        {
            var userId = context.User.FindFirstValue(JwtRegisteredClaimNames.Sub);
            if (!string.IsNullOrWhiteSpace(userId))
                scope["UserId"] = userId;
        }

        return logger.BeginScope(scope);
    }
}