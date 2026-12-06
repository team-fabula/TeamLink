using TeamLink.Api.Model;

namespace TeamLink.Api.Schema.Response;

public sealed record UserProfileResponse(
    Guid Id,
    string FirstName,
    string LastName,
    string Email,
    string? AvatarUrl,
    string? Bio
)
{
    public UserProfileResponse(User user) : this(
        user.Id, user.FirstName, user.LastName, user.Email, user.AvatarUrl, user.Bio)
    { }
}
