using Microsoft.AspNetCore.Authentication.JwtBearer;
using TeamLink.Api.Service;

namespace TeamLink.Api.Common.Authentication;

public sealed class JwtAuthenticationEvents(AuthService auth) : JwtBearerEvents
{
    public override async Task TokenValidated(TokenValidatedContext context)
    {
        if (!Guid.TryParse(context.Principal?.FindFirst("sub")?.Value, out var userId) ||
            !Guid.TryParse(context.Principal?.FindFirst("sid")?.Value, out var sessionId) ||
            !await auth.IsSessionActiveAsync(userId, sessionId, context.HttpContext.RequestAborted))
        {
            context.Fail("Invalid session.");
        }
    }

    public override async Task Challenge(JwtBearerChallengeContext context)
    {
        context.HandleResponse();
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        context.Response.Headers.WWWAuthenticate = "Bearer";
        await context.Response.WriteAsJsonAsync(new ApiErrorResponse("UNAUTHORIZED", "Authentication required."));
    }

    public override async Task Forbidden(ForbiddenContext context)
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        await context.Response.WriteAsJsonAsync(new ApiErrorResponse("FORBIDDEN", "Access denied."));
    }
}
