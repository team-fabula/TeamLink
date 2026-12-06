namespace TeamLink.Api.EventBus.Events.Auth;

// Published on logout. A Chat handler reacts with ConnectionRegistry.AbortSession(SessionId).
public sealed record SessionRevokedEvent(Guid ActorId, Guid SessionId) : UserEvent(ActorId)
{
    public override DomainEventType EventType => DomainEventType.SessionRevoked;
}