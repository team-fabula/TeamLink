using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TeamLink.Api.Common.Authentication;
using TeamLink.Api.Common.Middleware;
using TeamLink.Api.Data;
using TeamLink.Api.Repository;
using TeamLink.Api.Service;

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
            options.InvalidModelStateResponseFactory = _ => new BadRequestObjectResult(
                new ApiErrorResponse("INVALID_REQUEST", "Request validation failed."));
        });
        services.AddOpenApi();
        services.AddJwtAuthentication(configuration);
        services.AddSingleton<TokenService>();
        services.AddScoped<AuthRepository>();
        services.AddScoped<AuthService>();
        services.AddScoped<PermissionRepository>();
        services.AddScoped<ConversationPermissionService>();

        var connectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException("Connection string 'DefaultConnection' is not configured.");
        }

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
        app.UseMiddleware<ExceptionHandlingMiddleware>();
        app.UseHttpsRedirection();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapControllers();

        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi().AllowAnonymous();
        }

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
