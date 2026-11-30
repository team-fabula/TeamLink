using TeamLink.Api.Model;

namespace TeamLink.Api.Service;

public interface ITokenService
{
    string CreateAccessToken(Session session);
    (string Token, string Hash) NewRefreshToken();
    string HashRefreshToken(string token);
}
