using TeamLink.Api.Model;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public interface IUserService
{
    Task<UserProfileResponse> GetMeAsync(Guid userId, CancellationToken ct);
    Task<UserProfileResponse> UpdateMeAsync(Guid userId, UpdateUserRequest request, CancellationToken ct);
    Task<PublicUserResponse> GetUserAsync(Guid userId, CancellationToken ct);
    Task<User> RequireUserAsync(Guid userId, CancellationToken ct);
    Task<IReadOnlyList<User>> GetUsersAsync(Guid[] userIds, CancellationToken ct);
    Task<IEnumerable<PublicUserResponse>> SearchAsync(Guid userId, string query, CancellationToken ct);
}
