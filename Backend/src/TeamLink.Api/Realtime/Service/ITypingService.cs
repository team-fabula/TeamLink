namespace TeamLink.Api.Realtime.Service;

public interface ITypingService
{
    Task ForwardAsync(Guid userId, Guid conversationId);
}
