namespace TeamLink.Api.Settings;

public sealed class AuthSettings
{
    public string RefreshCookieName { get; set; } = "teamlink_refresh";
    public string Issuer { get; set; } = "TeamLink";
    public int AccessTokenMinutes { get; set; } = 15;
    public int RefreshTokenDays { get; set; } = 30;
    public int MaxFailedLoginAttempts { get; set; } = 5;
    public int LockoutMinutes { get; set; } = 15;
    public int PasswordWorkFactor { get; set; } = 12;
}
