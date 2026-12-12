using System.Text.Json;
using System.Text.Json.Serialization;
using TeamLink.Api.EventBus;
using TeamLink.Api.Realtime;
using TeamLink.Api.Realtime.Service;
using TeamLink.Api.Schema.Settings;

namespace TeamLink.Api.Common;

public static class RealtimeExtensions
{
    public static IServiceCollection AddCommonRealtime(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<RealtimeSettings>()
            .Bind(configuration.GetSection("Realtime"))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddSignalR()
            .AddJsonProtocol(options =>
            {
                options.PayloadSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
                options.PayloadSerializerOptions.Converters.Add(new JsonStringEnumConverter());
            });

        services.AddMemoryCache();
        services.AddSingleton<IConnectionRegistry, ConnectionRegistry>();
        services.AddSingleton<ITypingService, TypingService>();
        services.AddSingleton<RealtimeEventHandler>();
        services.AddSingleton<IEventHandler>(serviceProvider => serviceProvider.GetRequiredService<RealtimeEventHandler>());
        services.AddSingleton<ParticipantCacheInvalidationHandler>();
        services.AddSingleton<IEventHandler>(serviceProvider => serviceProvider.GetRequiredService<ParticipantCacheInvalidationHandler>());

        return services;
    }

    public static WebApplication UseCommonRealtime(this WebApplication app)
    {
        var hubPath = app.Configuration["SignalR:Path"];
        if (string.IsNullOrWhiteSpace(hubPath))
            throw new InvalidOperationException("SignalR path 'SignalR:Path' is not configured.");

        app.MapHub<ChatHub>(hubPath);

        return app;
    }
}