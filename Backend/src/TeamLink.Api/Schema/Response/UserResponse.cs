using TeamLink.Api.Model;

namespace TeamLink.Api.Schema.Response;

public sealed record UserResponse(
    Guid Id,
    string FirstName,
    string LastName,
    string Email
)
{
    public UserResponse(User user) : this(user.Id, user.FirstName, user.LastName, user.Email) { }
};