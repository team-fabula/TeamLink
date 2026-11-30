using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record AuthResult(
    TokenResponse Response,
    SessionPlatform Platform,
    string RefreshToken
);