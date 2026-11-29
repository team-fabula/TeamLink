using Microsoft.AspNetCore.Authentication.JwtBearer;
using TeamLink.Api.Common.Helper;
using TeamLink.Api.Exceptions;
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
        context.Response.Headers.WWWAuthenticate = "Bearer";

        await ProblemDetailsHelper.WriteProblemAsync(
            context.HttpContext,
            StatusCodes.Status401Unauthorized,
            ErrorCodes.Unauthorized,
            "Authentication required.");
    }

    public override async Task Forbidden(ForbiddenContext context)
    {
        await ProblemDetailsHelper.WriteProblemAsync(
            context.HttpContext,
            StatusCodes.Status403Forbidden,
            ErrorCodes.Forbidden,
            "Access denied.");
    }
}
