using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using TeamLink.Api.Exceptions;

namespace TeamLink.Api.Common.Authentication;

public static class ClaimsPrincipalExtensions
{
    public static (Guid UserId, Guid SessionId) GetSessionInfo(this ClaimsPrincipal user)
    {
        var sub = user.FindFirstValue(JwtRegisteredClaimNames.Sub) ?? user.FindFirstValue(ClaimTypes.NameIdentifier);
        var sid = user.FindFirstValue("sid");

        if (!Guid.TryParse(sub, out var userId) || !Guid.TryParse(sid, out var sessionId))
        {
            throw ApiException.Unauthorized(ErrorCodes.InvalidToken, "Invalid authentication token.");
        }

        return (userId, sessionId);
    }
}