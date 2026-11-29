namespace TeamLink.Api.Schema.Response;

public sealed record UserResponse(
    Guid Id,
    string FirstName,
    string LastName,
    string Email
);

public sealed record TokenResponse(
    string AccessToken,
    string? RefreshToken,
    int ExpiresIn,
    UserResponse User
);