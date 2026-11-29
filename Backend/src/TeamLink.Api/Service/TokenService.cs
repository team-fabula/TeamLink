using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using TeamLink.Api.Model;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Service;

public sealed class TokenService(SymmetricSecurityKey key, IOptions<AuthSettings> options)
{
    public static string NewRefreshToken()
    {
        return Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    }

    public static string HashRefreshToken(string token)
    {
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    }

    public string CreateAccessToken(Session session)
    {
        var settings = options.Value;
        var token = new JwtSecurityToken(settings.Issuer, settings.Issuer,
            [new Claim("sub", session.UserId.ToString()), new Claim("sid", session.Id.ToString())],
            expires: DateTime.UtcNow.AddMinutes(settings.AccessTokenMinutes),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
