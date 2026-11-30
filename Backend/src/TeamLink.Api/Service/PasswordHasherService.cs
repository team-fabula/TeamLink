using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Service;

public sealed class PasswordHasherService : IPasswordHasherService
{
    private readonly int _workFactor;
    private readonly string _dummyHash;

    public PasswordHasherService(IOptions<AuthSettings> options)
    {
        _workFactor = options.Value.PasswordWorkFactor;
        _dummyHash = BCrypt.Net.BCrypt.HashPassword("dummy-password-not-used", 12);
    }

    public string Hash(string password)
    {
        var normalizedInput = PreHashPassword(password);
        return BCrypt.Net.BCrypt.HashPassword(normalizedInput, _workFactor);
    }

    public bool Verify(string password, string passwordHash)
    {
        var normalizedInput = PreHashPassword(password);
        return BCrypt.Net.BCrypt.Verify(normalizedInput, passwordHash);
    }

    public bool VerifyDummy(string password)
    {
        var normalizedInput = PreHashPassword(password);
        Verify(normalizedInput, _dummyHash);
        return false;
    }

    private static string PreHashPassword(string password)
    {
        var bytes = Encoding.UTF8.GetBytes(password);
        var hash = SHA256.HashData(bytes);
        return Convert.ToBase64String(hash);
    }
}
