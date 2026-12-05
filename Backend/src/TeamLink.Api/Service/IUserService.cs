using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public interface IUserService
{
    Task<UserProfileResponse> UploadAvatarAsync(Guid userId, UploadAvatarRequest request, CancellationToken ct);
    Task<AvatarFile> GetAvatarAsync(Guid userId, string fileName, CancellationToken ct);
    Task<UserProfileResponse> GetMeAsync(Guid userId, CancellationToken ct);
    Task<UserProfileResponse> UpdateMeAsync(Guid userId, UpdateUserRequest request, CancellationToken ct);
    Task<PublicUserResponse> GetUserAsync(Guid userId, CancellationToken ct);
    Task<IReadOnlyList<PublicUserResponse>> SearchAsync(Guid userId, string query, CancellationToken ct);
}
