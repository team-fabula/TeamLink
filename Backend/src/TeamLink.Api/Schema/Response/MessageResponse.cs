using TeamLink.Api.Model;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record ReactionResponse(Guid? UserId, ReactionType ReactionType);

public sealed record AttachmentResponse(Guid Id, string FileName, string MimeType, long SizeBytes);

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
    IReadOnlyList<ReactionResponse> Reactions,
    IReadOnlyList<AttachmentResponse> Attachments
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
        m.Reactions.Select(r => new ReactionResponse(r.UserId, r.ReactionType)).ToList(),
        m.Attachments.Select(a => new AttachmentResponse(a.Id, a.FileName, a.MimeType, a.SizeBytes)).ToList())
    { }
}

public sealed record MessagePageResponse(IReadOnlyList<MessageResponse> Items, DateTime? NextBefore);