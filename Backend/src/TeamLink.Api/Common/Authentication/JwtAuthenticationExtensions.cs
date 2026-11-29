using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using TeamLink.Api.Settings;

namespace TeamLink.Api.Common.Authentication;

public static class JwtAuthenticationExtensions
{
    public static IServiceCollection AddJwtAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        var section = configuration.GetSection("Auth");
        var settings = section.Get<AuthSettings>() ?? new AuthSettings();
        services.AddOptions<AuthSettings>().Bind(section)
            .Validate(s => !string.IsNullOrWhiteSpace(s.RefreshCookieName) &&
                !string.IsNullOrWhiteSpace(s.Issuer) && s.AccessTokenMinutes > 0 &&
                s.RefreshTokenDays > 0 && s.MaxFailedLoginAttempts > 0 &&
                s.LockoutMinutes > 0 && s.PasswordWorkFactor is >= 4 and <= 16,
                "Invalid authentication settings.")
            .ValidateOnStart();

        var secret = section["SigningKey"];
        if (string.IsNullOrWhiteSpace(secret) || Encoding.UTF8.GetByteCount(secret) < 32)
        {
            throw new InvalidOperationException("Auth:SigningKey must contain at least 32 bytes.");
        }

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        services.AddSingleton(key);
        services.AddScoped<JwtAuthenticationEvents>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
        {
            options.MapInboundClaims = false;
            options.EventsType = typeof(JwtAuthenticationEvents);
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = settings.Issuer,
                ValidateAudience = true,
                ValidAudience = settings.Issuer,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = key,
                ValidateLifetime = true,
                ClockSkew = TimeSpan.Zero,
                ValidAlgorithms = [SecurityAlgorithms.HmacSha256]
            };
        });

        services.AddAuthorization(options =>
            options.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        return services;
    }
}
