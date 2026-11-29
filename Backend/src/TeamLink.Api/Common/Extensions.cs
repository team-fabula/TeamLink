using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using TeamLink.Api.Repository;
using TeamLink.Api.Service;
using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TeamLink.Api.Data;

namespace TeamLink.Api.Common;

public sealed record ApiErrorResponse(string Code, string Message);

public static class Extensions
{
    
    public static IServiceCollection AddCommonServices(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddControllers().ConfigureApiBehaviorOptions(options =>
        {
            options.InvalidModelStateResponseFactory = _ => new BadRequestObjectResult(new ApiErrorResponse("INVALID_REQUEST", "Request validation failed."));
        });
        services.AddOpenApi();
        var secret = configuration["Auth:SigningKey"];
        if (string.IsNullOrWhiteSpace(secret) || Encoding.UTF8.GetByteCount(secret) < 32)
            throw new InvalidOperationException("Auth:SigningKey must contain at least 32 bytes.");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        services.AddSingleton(key);
        services.AddSingleton<TokenService>();
        services.AddScoped<AuthRepository>();
        services.AddScoped<AuthService>();
        services.AddScoped<PermissionRepository>();
        services.AddScoped<ConversationPermissionService>();
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
        {
            options.MapInboundClaims = false;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true, ValidIssuer = TokenService.Issuer,
                ValidateAudience = true, ValidAudience = TokenService.Issuer,
                ValidateIssuerSigningKey = true, IssuerSigningKey = key,
                ValidateLifetime = true, ClockSkew = TimeSpan.Zero,
                ValidAlgorithms = [SecurityAlgorithms.HmacSha256]
            };
            options.Events = new JwtBearerEvents
            {
                OnTokenValidated = async context =>
                {
                    if (!Guid.TryParse(context.Principal?.FindFirst("sub")?.Value, out var user) ||
                        !Guid.TryParse(context.Principal?.FindFirst("sid")?.Value, out var session) ||
                        !await context.HttpContext.RequestServices.GetRequiredService<AuthRepository>().IsSessionActiveAsync(user, session, context.HttpContext.RequestAborted))
                        context.Fail("Invalid session.");
                },
                OnChallenge = async context =>
                {
                    context.HandleResponse(); context.Response.StatusCode = 401;
                    context.Response.Headers.WWWAuthenticate = "Bearer";
                    await context.Response.WriteAsJsonAsync(new ApiErrorResponse("UNAUTHORIZED", "Authentication required."));
                },
                OnForbidden = async context =>
                {
                    context.Response.StatusCode = 403;
                    await context.Response.WriteAsJsonAsync(new ApiErrorResponse("FORBIDDEN", "Access denied."));
                }
            };
        });
        services.AddAuthorization(options => options.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
        
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' is not configured.");

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString));

        return services;
    }

    public static async Task ApplyDatabaseMigrationsAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await dbContext.Database.MigrateAsync();
    }

    public static WebApplication UseCommonMiddleware(this WebApplication app)
    {
        app.UseExceptionHandler(errorApp =>
        {
            errorApp.Run(async context =>
            {
                var feature = context.Features.Get<IExceptionHandlerFeature>();
                var error = feature?.Error as ApiException;
                context.Response.StatusCode = error?.Status ?? 500;
                await context.Response.WriteAsJsonAsync(new ApiErrorResponse(error?.Code ?? "INTERNAL_ERROR", error?.Message ?? "An unexpected error occurred."));
            });
        });

        app.UseHttpsRedirection();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapControllers();
        if (app.Environment.IsDevelopment()) app.MapOpenApi().AllowAnonymous();
        return app;
    }

    public static void HasEnumCheckConstraint<TEntity, TEnum>(this EntityTypeBuilder<TEntity> builder, string columnName)
        where TEntity : class
        where TEnum : struct, Enum
    {
        var tableName = builder.Metadata.GetTableName();
        var allowedValues = string.Join(", ", Enum.GetNames<TEnum>().Select(v => $"'{v}'"));
        var constraintName = $"CK_{tableName}_{columnName}";
        var sql = $"\"{columnName}\" IN ({allowedValues})";

        builder.ToTable(table => table.HasCheckConstraint(constraintName, sql));
    }
}