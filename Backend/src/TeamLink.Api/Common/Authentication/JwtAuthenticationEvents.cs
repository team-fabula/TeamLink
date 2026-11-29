using Microsoft.AspNetCore.Authentication.JwtBearer;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Service;

namespace TeamLink.Api.Common.Authentication;

public sealed class JwtAuthenticationEvents(AuthService auth) : JwtBearerEvents
{
    /*
        iss - Issuer
        sub - UserId
        aud - Audience
        exp - Expiration
        iat - Issued At
        jti - JWT ID
        sid - SessionId
    */

    public override async Task TokenValidated(TokenValidatedContext context)
    {
        var hasUserId = Guid.TryParse(context.Principal?.FindFirst("sub")?.Value, out var userId);
        var hasSessionId = Guid.TryParse(context.Principal?.FindFirst("sid")?.Value, out var sessionId);

        if (!hasUserId || !hasSessionId)
        {
            context.Fail("Invalid token claims.");
            return;
        }

        var isActive = await auth.IsSessionActiveAsync(userId, sessionId, context.HttpContext.RequestAborted);

        if (!isActive)
            context.Fail("Invalid session.");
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
