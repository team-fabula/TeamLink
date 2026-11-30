namespace TeamLink.Api.Service;

public interface ICookieService
{
    void SetRefreshToken(HttpResponse response, string token);
    string? GetRefreshToken(HttpRequest request);
    void ClearRefreshToken(HttpResponse response);
}
