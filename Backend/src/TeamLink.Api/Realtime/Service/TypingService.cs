using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using TeamLink.Api.Realtime;
using TeamLink.Api.Schema.Response;
using TeamLink.Api.Schema.Settings;
using TeamLink.Api.Service;

namespace TeamLink.Api.Realtime.Service;

public sealed class TypingService : ITypingService
{
    private const string TypingEventType = "Typing";

    private readonly IMemoryCache _cache;
    private readonly IHubContext<ChatHub, IChatClient> _hubContext;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly RealtimeSettings _settings;
    private readonly ILogger<TypingService> _logger;
    private readonly object _throttleLock = new();

    public TypingService(
        IMemoryCache cache,
        IHubContext<ChatHub, IChatClient> hubContext,
        IServiceScopeFactory scopeFactory,
        IOptions<RealtimeSettings> options,
        ILogger<TypingService> logger)
    {
        _cache = cache;
        _hubContext = hubContext;
        _scopeFactory = scopeFactory;
        _settings = options.Value;
        _logger = logger;
    }

    public async Task ForwardAsync(Guid userId, Guid conversationId)
    {
        if (conversationId == Guid.Empty)
            return;

        var participantIds = await GetParticipantIdsAsync(conversationId);
        if (!participantIds.Contains(userId))
            return;

        if (!TryAcquireThrottle(userId, conversationId))
            return;

        var groups = participantIds
            .Where(participantId => participantId != userId)
            .Select(RealtimeNames.UserGroup)
            .ToArray();
        if (groups.Length == 0)
            return;

        var envelope = new EventEnvelope(
            EventId: Guid.NewGuid(),
            Type: TypingEventType,
            Version: 1,
            ConversationId: conversationId,
            OccurredAt: DateTime.UtcNow,
            Payload: new TypingPayload(userId));

        await _hubContext.Clients.Groups(groups).ReceiveEvent(envelope);
    }

    private async Task<IReadOnlySet<Guid>> GetParticipantIdsAsync(Guid conversationId)
    {
        var cacheKey = RealtimeNames.ConversationParticipantsCacheKey(conversationId);
        var participantIds = await _cache.GetOrCreateAsync(cacheKey, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(_settings.ParticipantCacheSeconds);

            await using var scope = _scopeFactory.CreateAsyncScope();
            var conversationService = scope.ServiceProvider.GetRequiredService<IConversationService>();
            var ids = await conversationService.GetActiveParticipantIdsAsync(conversationId, CancellationToken.None);
            return ids.ToHashSet();
        });

        return participantIds ?? throw new InvalidOperationException("The participant cache factory returned no participant set.");
    }

    private bool TryAcquireThrottle(Guid userId, Guid conversationId)
    {
        var cacheKey = RealtimeNames.TypingThrottleCacheKey(userId, conversationId);
        lock (_throttleLock)
        {
            if (_cache.TryGetValue(cacheKey, out _))
                return false;

            _cache.Set(cacheKey, true, TimeSpan.FromMilliseconds(_settings.TypingThrottleMilliseconds));
            return true;
        }
    }
}
