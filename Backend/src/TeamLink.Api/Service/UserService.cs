using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public sealed class UserService : IUserService
{
    private const int MaxSearchResults = 50;
    private readonly IUserRepository _repository;

    public UserService(IUserRepository repository)
    {
        _repository = repository;
    }

    public async Task<UserProfileResponse> GetMeAsync(Guid userId, CancellationToken ct)
    {
        var user = await RequireUserAsync(userId, ct);
        return new UserProfileResponse(user);
    }

    public async Task<UserProfileResponse> UpdateMeAsync(Guid userId, UpdateUserRequest request, CancellationToken ct)
    {
        var updated = await _repository.UpdateProfileAsync(
            userId, request.FirstName?.Trim(), request.LastName?.Trim(), request.Bio?.Trim(), DateTime.UtcNow, ct);

        if (updated != 1)
            throw UserNotFound();

        return await GetMeAsync(userId, ct);
    }

    public async Task<PublicUserResponse> GetUserAsync(Guid userId, CancellationToken ct)
    {
        var user = await RequireUserAsync(userId, ct);
        return new PublicUserResponse(user);
    }

    public async Task<IReadOnlyList<PublicUserResponse>> GetUsersAsync(Guid[] userIds, CancellationToken ct)
    {
        var users = await _repository.GetUsersAsync(userIds, ct);
        return users.Select(u => new PublicUserResponse(u)).ToList();
    }

    public async Task<IEnumerable<PublicUserResponse>> SearchAsync(Guid userId, string query, CancellationToken ct)
    {
        var users = await _repository.SearchAsync(userId, query.Trim(), MaxSearchResults, ct);
        return users.Select(u => new PublicUserResponse(u));
    }

    private async Task<User> RequireUserAsync(Guid userId, CancellationToken ct)
    {
        return await _repository.GetUserAsync(userId, ct) ?? throw UserNotFound();
    }

    private static ApiException UserNotFound() =>
        ApiException.NotFound(ErrorCodes.UserNotFound, "User not found.");
}
