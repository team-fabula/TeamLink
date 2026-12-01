using System.Text.Json;
using System.Text.Json.Serialization;
using TeamLink.Api.EventBus;
using TeamLink.Api.Realtime;
using TeamLink.Api.Realtime.Service;

namespace TeamLink.Api.Common;

public static class RealtimeExtensions
{
    public static IServiceCollection AddCommonRealtime(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSignalR(options =>
            {
                options.MaximumReceiveMessageSize = 32 * 1024;
                options.KeepAliveInterval = TimeSpan.FromSeconds(15);
                options.ClientTimeoutInterval = TimeSpan.FromSeconds(30);
            })
            .AddJsonProtocol(options =>
            {
                options.PayloadSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
                options.PayloadSerializerOptions.Converters.Add(new JsonStringEnumConverter());
            });

        services.AddSingleton<IConnectionRegistry, ConnectionRegistry>();
        services.AddSingleton<ChatEventHandler>();
        services.AddSingleton<IEventHandler>(serviceProvider => serviceProvider.GetRequiredService<ChatEventHandler>());

        return services;
    }

    public static WebApplication UseCommonRealtime(this WebApplication app)
    {
        app.MapHub<ChatHub>("/hubs/chat");

        return app;
    }
}