using TeamLink.Api.Model;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Response;

public sealed record ParticipantResponse(
    Guid UserId,
    string FirstName,
    string LastName,
    string? AvatarUrl,
    ConversationParticipantRole Role,
    DateTime JoinedAt)
{
    public ParticipantResponse(ConversationParticipant p) : this(
        p.UserId, p.User.FirstName, p.User.LastName, p.User.AvatarUrl, p.Role, p.JoinedAt)
    { }
}