using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using TeamLink.Api.Common.Helper;
using TeamLink.Api.Exceptions;
using TeamLink.Api.Service;

namespace TeamLink.Api.Common.Authentication;

public sealed class JwtAuthenticationEvents(
    IAuthService auth,
    IConfiguration configuration,
    ProblemDetailsFactory problemDetailsFactory) : JwtBearerEvents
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

    public override Task MessageReceived(MessageReceivedContext context)
    {
        var hubPath = configuration["SignalR:Path"];
        if (!string.IsNullOrWhiteSpace(hubPath)
            && context.Request.Path.StartsWithSegments(hubPath)
            && context.Request.Query.TryGetValue("access_token", out var accessToken))
        {
            context.Token = accessToken;
        }

        return base.MessageReceived(context);
    }

    public override async Task TokenValidated(TokenValidatedContext context)
    {
        if (!context.Principal.TryGetSessionInfo(out var userId, out var sessionId))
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
            problemDetailsFactory,
            StatusCodes.Status401Unauthorized,
            ErrorCodes.Unauthorized,
            "Authentication required.");
    }

    public override async Task Forbidden(ForbiddenContext context)
    {
        await ProblemDetailsHelper.WriteProblemAsync(
            context.HttpContext,
            problemDetailsFactory,
            StatusCodes.Status403Forbidden,
            ErrorCodes.Forbidden,
            "Access denied.");
    }
}
