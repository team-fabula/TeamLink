using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using TeamLink.Api.Exceptions;

namespace TeamLink.Api.Common.Authentication;

public static class ClaimsPrincipalExtensions
{
    public static bool TryGetSessionInfo(this ClaimsPrincipal? user, out Guid userId, out Guid sessionId)
    {
        userId = Guid.Empty;
        sessionId = Guid.Empty;

        if (user is null)
            return false;

        var sub = user.FindFirstValue(JwtRegisteredClaimNames.Sub) ?? user.FindFirstValue(ClaimTypes.NameIdentifier);
        var sid = user.FindFirstValue("sid");

        return Guid.TryParse(sub, out userId) && Guid.TryParse(sid, out sessionId);
    }

    public static (Guid UserId, Guid SessionId) GetSessionInfo(this ClaimsPrincipal user)
    {
        if (!user.TryGetSessionInfo(out var userId, out var sessionId))
        {
            throw ApiException.Unauthorized(ErrorCodes.InvalidToken, "Invalid authentication token.");
        }

        return (userId, sessionId);
    }
}