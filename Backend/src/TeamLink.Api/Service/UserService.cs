using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Storage;

namespace TeamLink.Api.Service;

public sealed class UserService : IUserService
{
    private const int MaxSearchResults = 50;
    private readonly IUserRepository _repository;
    private readonly IAvatarStorage _avatarStorage;
    private readonly ILogger<UserService> _logger;

    public UserService(IUserRepository repository, IAvatarStorage avatarStorage, ILogger<UserService> logger)
    {
        _repository = repository;
        _avatarStorage = avatarStorage;
        _logger = logger;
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

    public async Task<IReadOnlyList<PublicUserResponse>> SearchAsync(Guid userId, string query, CancellationToken ct)
    {
        var users = await _repository.SearchAsync(userId, query.Trim(), MaxSearchResults, ct);
        return users.Select(u => new PublicUserResponse(u)).ToList();
    }

    public async Task<UserProfileResponse> UploadAvatarAsync(Guid userId, UploadAvatarRequest request, CancellationToken ct)
    {
        var user = await RequireUserAsync(userId, ct);
        var file = request.File!;
        var extension = await GetAvatarExtensionAsync(file, ct);

        await using var stream = file.OpenReadStream();
        var fileName = await _avatarStorage.SaveAsync(stream, extension, ct);
        var avatarUrl = AvatarUrl(userId, fileName);

        // The file is stored before the URL is published. If the database outcome
        // is unknown (e.g. connection loss), keep the file rather than risk a broken URL.
        var updated = await _repository.UpdateAvatarAsync(userId, user.AvatarUrl, avatarUrl, DateTime.UtcNow, ct);
        if (updated != 1)
        {
            TryDeleteAvatar(fileName);
            throw ApiException.Conflict(ErrorCodes.AvatarConflict, "The avatar was changed by another request. Please try again.");
        }

        // Remove the previous file only after the new URL has been committed.
        var prefix = $"/api/v1/users/{userId}/avatar/";
        if (user.AvatarUrl is not null && user.AvatarUrl.StartsWith(prefix, StringComparison.Ordinal))
            TryDeleteAvatar(user.AvatarUrl[prefix.Length..]);

        return await GetMeAsync(userId, ct);
    }

    public async Task<AvatarFile> GetAvatarAsync(Guid userId, string fileName, CancellationToken ct)
    {
        var user = await RequireUserAsync(userId, ct);
        if (user.AvatarUrl != AvatarUrl(userId, fileName))
            throw AvatarNotFound();

        return _avatarStorage.OpenRead(fileName) ?? throw AvatarNotFound();
    }

    private static string AvatarUrl(Guid userId, string fileName) =>
        $"/api/v1/users/{userId}/avatar/{fileName}";

    private static async Task<string> GetAvatarExtensionAsync(IFormFile file, CancellationToken ct)
    {
        if (file.Length == 0 || file.Length > UploadAvatarRequest.MaxFileSize)
            throw ApiException.BadRequest(ErrorCodes.InvalidAvatar, "Avatar must be between 1 byte and 5 MB.");

        await using var stream = file.OpenReadStream();
        var header = new byte[8];
        var read = await stream.ReadAtLeastAsync(header, header.Length, throwIfEndOfStream: false, cancellationToken: ct);

        // Do not trust the original file name or the supplied MIME type.
        if (read == 8 && header.AsSpan().SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }))
            return ".png";

        if (read >= 3 && header[0] == 255 && header[1] == 216 && header[2] == 255)
            return ".jpg";

        throw ApiException.BadRequest(ErrorCodes.InvalidAvatar, "Only PNG and JPEG avatars are supported.");
    }

    private void TryDeleteAvatar(string fileName)
    {
        try
        {
            _avatarStorage.Delete(fileName);
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            _logger.LogWarning(exception, "Failed to remove a replaced avatar file.");
        }
    }

    private static ApiException AvatarNotFound() =>
        ApiException.NotFound(ErrorCodes.AvatarNotFound, "Avatar not found.");

    private async Task<User> RequireUserAsync(Guid userId, CancellationToken ct)
    {
        return await _repository.GetUserAsync(userId, ct) ?? throw UserNotFound();
    }

    private static ApiException UserNotFound() =>
        ApiException.NotFound(ErrorCodes.UserNotFound, "User not found.");
}
