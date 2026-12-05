using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Storage;

public interface IAvatarStorage
{
    Task<string> SaveAsync(Stream content, string extension, CancellationToken ct);
    AvatarFile? OpenRead(string fileName);
    void Delete(string fileName);
}
