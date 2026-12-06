using TeamLink.Api.Schema.Enum;
using TeamLink.Api.Schema.Request;
using TeamLink.Api.Schema.Response;

namespace TeamLink.Api.Service;

public interface IMessageService
{
    Task<MessageResponse> SendAsync(Guid userId, Guid conversationId, MessageRequest request, CancellationToken ct);
    Task<MessagePageResponse> GetHistoryAsync(Guid userId, Guid conversationId, DateTime? before, Guid? beforeId, int? limit, CancellationToken ct);
    Task<IEnumerable<ShortMessageResponse>> SearchAsync(Guid userId, Guid conversationId, string query, CancellationToken ct);
    Task<IEnumerable<ShortMessageResponse>> GetPinnedAsync(Guid userId, Guid conversationId, CancellationToken ct);
    Task<MessageResponse> EditAsync(Guid userId, Guid conversationId, Guid messageId, MessageRequest request, CancellationToken ct);
    Task DeleteAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct);
    Task<MessageResponse> SetReactionAsync(Guid userId, Guid conversationId, Guid messageId, ReactionType reactionType, CancellationToken ct);
    Task<MessageResponse> RemoveReactionAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct);
    Task<MessageResponse> PinAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct);
    Task<MessageResponse> UnpinAsync(Guid userId, Guid conversationId, Guid messageId, CancellationToken ct);
}