namespace TeamLink.Api.Service;

public interface IPasswordHasherService
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
    bool VerifyDummy(string password);
}
