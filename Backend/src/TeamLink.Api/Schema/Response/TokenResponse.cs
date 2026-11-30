namespace TeamLink.Api.Schema.Response;

public sealed record TokenResponse(
    string AccessToken,
    string? RefreshToken,
    int ExpiresIn,
    UserResponse? User
);