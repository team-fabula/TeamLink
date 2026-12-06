using TeamLink.Api.Model;

namespace TeamLink.Api.Schema.Response;

public sealed record PublicUserResponse(
    Guid Id,
    string FirstName,
    string LastName,
    string? AvatarUrl,
    string? Bio
)
{
    public PublicUserResponse(User user) : this(
        user.Id, user.FirstName, user.LastName, user.AvatarUrl, user.Bio)
    { }
}
