using Microsoft.AspNetCore.SignalR;
using TeamLink.Api.EventBus;
using TeamLink.Api.EventBus.Events;
using TeamLink.Api.EventBus.Events.Auth;
using TeamLink.Api.EventBus.Events.Conversations;
using TeamLink.Api.EventBus.Events.Messages;
using TeamLink.Api.EventBus.Events.System;
using TeamLink.Api.Realtime.Service;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Realtime;

public sealed class RealtimeEventHandler : IEventHandler
{
    private readonly IHubContext<ChatHub, IChatClient> _hubContext;
    private readonly ILogger<RealtimeEventHandler> _logger;
    private readonly IConnectionRegistry _connectionRegistry;

    public RealtimeEventHandler(
        IHubContext<ChatHub, IChatClient> hubContext,
        ILogger<RealtimeEventHandler> logger,
        IConnectionRegistry connectionRegistry)
    {
        _hubContext = hubContext;
        _logger = logger;
        _connectionRegistry = connectionRegistry;
    }

    public async Task HandleAsync(DomainEvent e, CancellationToken ct)
    {
        if (e is SessionRevokedEvent revoked)
        {
            _connectionRegistry.AbortSession(revoked.SessionId);
            return;
        }

        if (e is not IDeliverableEvent deliverable) return;

        var envelope = Map(e);
        if (envelope is null)
        {
            _logger.LogWarning("No envelope mapping for {EventType} ({EventId}).", e.EventType.ToString(), e.EventId);
            return;
        }

        var groups = deliverable.RecipientIds.Distinct().Select(RealtimeNames.UserGroup).ToList();
        if (groups.Count > 0)
        {
            await _hubContext.Clients.Groups(groups).ReceiveEvent(envelope);
        }
    }

    private static EventEnvelope? Map(DomainEvent e)
    {
        object? payload = e switch
        {
            // Messages
            MessageSentEvent x => new MessageSentPayload(x.Message),
            MessageEditedEvent x => new MessageEditedPayload(x.MessageId, x.Content, x.EditedAt),
            MessageDeletedEvent x => new MessageDeletedPayload(x.MessageId),
            ReactionChangedEvent x => new ReactionChangedPayload(x.ActorId, x.MessageId, x.Reaction),
            PinChangedEvent x => new PinChangedPayload(x.ActorId, x.MessageId, x.IsPinned),
            MessagesDeliveredEvent x => new MessagesDeliveredPayload(x.ActorId, x.MessageIds, x.DeliveredAt),
            MessagesReadEvent x => new MessagesReadPayload(x.ActorId, x.LastReadMessageId, x.ReadAt),

            // Conversations
            ConversationCreatedEvent x => new ConversationCreatedPayload(x.ConversationType, x.Name, x.ParticipantIds),
            ParticipantAddedEvent x => new ParticipantChangedPayload(x.ActorId, x.ParticipantId),
            ParticipantRemovedEvent x => new ParticipantChangedPayload(x.ActorId, x.ParticipantId),
            ParticipantLeftEvent x => new ParticipantChangedPayload(x.ActorId, x.ActorId),
            ParticipantRoleChangedEvent x => new ParticipantRoleChangedPayload(x.ActorId, x.ParticipantId, x.NewRole),

            // System
            NotificationCreatedEvent x => new NotificationCreatedPayload(x.Notification),
            PresenceChangedEvent x => new PresenceChangedPayload(x.UserId, x.IsOnline, x.LastSeenAt),

            _ => null
        };

        if (payload is null) return null;

        return new EventEnvelope(
            EventId: e.EventId,
            Type: e.EventType.ToString(),
            Version: 1,
            ConversationId: (e as IConversationScoped)?.ConversationId,
            OccurredAt: e.OccurredAt,
            Payload: payload
        );
    }
}