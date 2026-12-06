using TeamLink.Api.Model;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record ShortMessageResponse(
    Guid Id,
    Guid ConversationId,
    Guid? SenderId,
    MessageType Type,
    string? Content,
    DateTime CreatedAt,
    DateTime? EditedAt,
    bool IsPinned)
{
    public ShortMessageResponse(Message message) : this(
        message.Id,
        message.ConversationId,
        message.SenderId,
        message.Type,
        message.Content,
        message.CreatedAt,
        message.EditedAt,
        message.PinnedMessage is not null)
    { }

    public ShortMessageResponse(Message message, bool isPinned) : this(
        message.Id,
        message.ConversationId,
        message.SenderId,
        message.Type,
        message.Content,
        message.CreatedAt,
        message.EditedAt,
        isPinned)
    { }
}
