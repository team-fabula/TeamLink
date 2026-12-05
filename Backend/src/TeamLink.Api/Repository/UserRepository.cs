using Microsoft.EntityFrameworkCore;
using TeamLink.Api.Data;
using TeamLink.Api.Model;

namespace TeamLink.Api.Repository;

public sealed class UserRepository : IUserRepository
{
    private readonly ApplicationDbContext _db;

    public UserRepository(ApplicationDbContext db)
    {
        _db = db;
    }

    public Task<User?> GetUserAsync(Guid userId, CancellationToken ct)
    {
        return _db.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.Id == userId, ct);
    }

    public Task<List<User>> SearchAsync(Guid userId, string query, int take, CancellationToken ct)
    {
        var escaped = query.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
        var pattern = $"%{escaped}%";

        return _db.Users
            .AsNoTracking()
            .Where(u => u.Id != userId
                        && (EF.Functions.ILike(u.FirstName + " " + u.LastName, pattern, "\\")
                            || EF.Functions.ILike(u.LastName + " " + u.FirstName, pattern, "\\")))
            .OrderBy(u => u.FirstName)
            .ThenBy(u => u.LastName)
            .ThenBy(u => u.Id)
            .Take(take)
            .ToListAsync(ct);
    }

    public Task<int> UpdateAvatarAsync(Guid userId, string? expectedAvatarUrl, string avatarUrl, DateTime now, CancellationToken ct)
    {
        // A concurrent replacement must not overwrite an avatar it did not read.
        return _db.Users
            .Where(u => u.Id == userId && u.AvatarUrl == expectedAvatarUrl)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(u => u.AvatarUrl, avatarUrl)
                .SetProperty(u => u.UpdatedAt, u => u.UpdatedAt < now ? now : u.UpdatedAt), ct);
    }

    public Task<int> UpdateProfileAsync(Guid userId, string? firstName, string? lastName, string? bio, DateTime now, CancellationToken ct)
    {
        // Update only the provided fields. An empty bio clears the existing value.
        return _db.Users
            .Where(u => u.Id == userId)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(u => u.FirstName, u => firstName ?? u.FirstName)
                .SetProperty(u => u.LastName, u => lastName ?? u.LastName)
                .SetProperty(u => u.Bio, u => bio == null ? u.Bio : bio == "" ? null : bio)
                .SetProperty(u => u.UpdatedAt, u => u.UpdatedAt < now ? now : u.UpdatedAt), ct);
    }
}
