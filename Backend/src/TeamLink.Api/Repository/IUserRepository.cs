using TeamLink.Api.Model;

namespace TeamLink.Api.Repository;

public interface IUserRepository
{
    Task<User?> GetUserAsync(Guid userId, CancellationToken ct);
    Task<List<User>> SearchAsync(Guid userId, string query, int take, CancellationToken ct);
    Task<int> UpdateAvatarAsync(Guid userId, string? expectedAvatarUrl, string avatarUrl, DateTime now, CancellationToken ct);
    Task<int> UpdateProfileAsync(Guid userId, string? firstName, string? lastName, string? bio, DateTime now, CancellationToken ct);
}
