using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using TeamLink.Api.Model;
namespace TeamLink.Api.Service;
public sealed class TokenService(SymmetricSecurityKey key)
{
    public const string Issuer = "TeamLink";
    public static string NewRefreshToken() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    public static string HashRefreshToken(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    public string CreateAccessToken(Session session) => new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(Issuer, Issuer,
        [new Claim("sub", session.UserId.ToString()), new Claim("sid", session.Id.ToString())],
        expires: DateTime.UtcNow.AddMinutes(15), signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256)));
}
