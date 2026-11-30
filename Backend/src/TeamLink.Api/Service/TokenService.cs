using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using TeamLink.Api.Model;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Service;

public sealed class TokenService : ITokenService
{

    private readonly AuthSettings _settings;
    private readonly SigningCredentials _signingCredentials;
    private readonly JwtSecurityTokenHandler _tokenHandler;

    public TokenService(SymmetricSecurityKey key, IOptions<AuthSettings> options)
    {
        _settings = options.Value;
        _signingCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        _tokenHandler = new JwtSecurityTokenHandler();
    }

    public string CreateAccessToken(Session session)
    {
        Claim[] claims =
        [
            new(JwtRegisteredClaimNames.Sub, session.UserId.ToString()),
            new("sid", session.Id.ToString())
        ];

        var token = new JwtSecurityToken(
            issuer: _settings.Issuer,
            audience: _settings.Issuer,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(_settings.AccessTokenMinutes),
            signingCredentials: _signingCredentials);

        return _tokenHandler.WriteToken(token);
    }

    public (string Token, string Hash) NewRefreshToken()
    {
        var randomBytes = RandomNumberGenerator.GetBytes(32);
        var token = Convert.ToHexString(randomBytes);
        var hash = HashRefreshToken(token);

        return (token, hash);
    }

    public string HashRefreshToken(string token)
    {
        var tokenBytes = Encoding.UTF8.GetBytes(token);
        var hashBytes = SHA256.HashData(tokenBytes);
        return Convert.ToHexString(hashBytes);
    }
}
