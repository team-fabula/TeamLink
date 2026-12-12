using Microsoft.Extensions.Caching.Memory;
using TeamLink.Api.EventBus;
using TeamLink.Api.EventBus.Events;
using TeamLink.Api.EventBus.Events.Conversations;

namespace TeamLink.Api.Realtime;

public sealed class ParticipantCacheInvalidationHandler : IEventHandler
{
    private readonly IMemoryCache _cache;

    public ParticipantCacheInvalidationHandler(IMemoryCache cache)
    {
        _cache = cache;
    }

    public Task HandleAsync(DomainEvent e, CancellationToken ct)
    {
        var conversationId = e switch
        {
            ConversationCreatedEvent created => created.ConversationId,
            ParticipantAddedEvent added => added.ConversationId,
            ParticipantRemovedEvent removed => removed.ConversationId,
            ParticipantLeftEvent left => left.ConversationId,
            _ => (Guid?)null
        };

        if (conversationId.HasValue)
            _cache.Remove(RealtimeNames.ConversationParticipantsCacheKey(conversationId.Value));

        return Task.CompletedTask;
    }
}
