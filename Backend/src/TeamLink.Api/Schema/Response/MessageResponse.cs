using TeamLink.Api.Model;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record MessageResponse(
    Guid Id,
    Guid ConversationId,
    Guid? SenderId,
    MessageType Type,
    string? Content,
    bool IsDeleted,
    DateTime CreatedAt,
    DateTime? EditedAt,
    DateTime? DeletedAt,
    bool IsPinned,
    IReadOnlyList<ReactionResponse> Reactions
)
{
    public MessageResponse(Message m) : this(
        m.Id,
        m.ConversationId,
        m.SenderId,
        m.Type,
        m.Content,
        m.IsDeleted,
        m.CreatedAt,
        m.EditedAt,
        m.DeletedAt,
        m.PinnedMessage is not null,
        m.Reactions.Select(r => new ReactionResponse(r.UserId, r.ReactionType)).ToList())
    { }
}