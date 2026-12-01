using TeamLink.Api.EventBus;

namespace TeamLink.Api.Common;

public static class EventBusExtensions
{
    public static IServiceCollection AddCommonEventBus(this IServiceCollection services, IConfiguration configuration)
    {
        // EventBus uses a in-memory channel; register it as a hosted service (backround worker) too
        services.AddSingleton<ChannelEventBus>();
        services.AddSingleton<IEventBus>(serviceProvider => serviceProvider.GetRequiredService<ChannelEventBus>());
        services.AddSingleton<IHostedService>(serviceProvider => serviceProvider.GetRequiredService<ChannelEventBus>());

        return services;
    }
}