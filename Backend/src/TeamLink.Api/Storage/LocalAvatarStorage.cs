using Microsoft.Extensions.Options;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Storage;

public sealed class LocalAvatarStorage : IAvatarStorage
{
    private readonly string _directory;

    public LocalAvatarStorage(IWebHostEnvironment environment, IOptions<AvatarStorageSettings> options)
    {
        _directory = Path.GetFullPath(options.Value.Path, environment.ContentRootPath);
    }

    public async Task<string> SaveAsync(Stream content, string extension, CancellationToken ct)
    {
        if (extension is not (".png" or ".jpg"))
            throw new ArgumentException("Unsupported avatar extension.", nameof(extension));

        Directory.CreateDirectory(_directory);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var path = Path.Combine(_directory, fileName);
        var temporaryPath = path + ".tmp";

        try
        {
            await using (var destination = new FileStream(temporaryPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, FileOptions.Asynchronous))
            {
                await content.CopyToAsync(destination, ct);
            }

            // The final file is visible only after the upload is complete.
            File.Move(temporaryPath, path);
            return fileName;
        }
        finally
        {
            File.Delete(temporaryPath);
        }
    }

    public AvatarFile? OpenRead(string fileName)
    {
        var contentType = GetContentType(fileName);
        if (contentType is null)
            return null;

        try
        {
            var stream = new FileStream(Path.Combine(_directory, fileName), FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete, 81920, FileOptions.Asynchronous);
            return new AvatarFile(stream, contentType);
        }
        catch (FileNotFoundException)
        {
            return null;
        }
        catch (DirectoryNotFoundException)
        {
            return null;
        }
    }

    public void Delete(string fileName)
    {
        if (GetContentType(fileName) is not null && Directory.Exists(_directory))
            File.Delete(Path.Combine(_directory, fileName));
    }

    private static string? GetContentType(string fileName)
    {
        // Accept only server-generated keys, never client-supplied paths.
        if (fileName.Length != 36 || !Guid.TryParseExact(fileName[..32], "N", out _))
            return null;

        return fileName[32..] switch
        {
            ".png" => "image/png",
            ".jpg" => "image/jpeg",
            _ => null
        };
    }
}
