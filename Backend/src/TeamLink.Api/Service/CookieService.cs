using Microsoft.Extensions.Options;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Service;

public sealed class CookieService : ICookieService
{
    private readonly AuthSettings _settings;

    public CookieService(IOptions<AuthSettings> options)
    {
        _settings = options.Value;
    }

    public void SetRefreshToken(HttpResponse response, string token)
    {
        response.Cookies.Append(_settings.RefreshCookieName, token, CreateRefreshCookieOptions());
    }

    public string? GetRefreshToken(HttpRequest request)
    {
        return request.Cookies[_settings.RefreshCookieName];
    }

    public void ClearRefreshToken(HttpResponse response)
    {
        response.Cookies.Delete(_settings.RefreshCookieName, CreateRefreshCookieOptions());
    }

    private CookieOptions CreateRefreshCookieOptions()
    {
        return new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.Strict,
            Path = _settings.RefreshCookiePath,
            MaxAge = TimeSpan.FromDays(_settings.RefreshTokenDays)
        };
    }
}