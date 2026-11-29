using TeamLink.Api.Exceptions;
using TeamLink.Api.Model;
using TeamLink.Api.Repository;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Service;

public sealed class ConversationPermissionService(PermissionRepository repository)
{
    public async Task<ConversationParticipant> RequireParticipantAsync(Guid user, Guid conversation, CancellationToken ct)
    {
        return await repository.MembershipAsync(user, conversation, ct) ?? throw Forbidden();
    }

    public async Task RequireGroupMemberAsync(Guid user, Guid conversation, CancellationToken ct)
    {
        var member = await RequireParticipantAsync(user, conversation, ct);
        if (member.Conversation.Type != ConversationType.GROUP)
        {
            throw Forbidden();
        }
    }

    public async Task RequireGroupAdminAsync(Guid user, Guid conversation, CancellationToken ct)
    {
        var member = await RequireParticipantAsync(user, conversation, ct);
        if (member.Conversation.Type != ConversationType.GROUP || member.Role != ConversationParticipantRole.ADMIN)
        {
            throw Forbidden();
        }
    }

    // Fail closed until explicit history-access start is added to the data model.
    public async Task RequireMessageReadAsync(Guid user, Guid messageId, CancellationToken ct)
    {
        var message = await repository.MessageAsync(messageId, ct) ?? throw Forbidden();
        var member = await RequireParticipantAsync(user, message.ConversationId, ct);
        if (message.CreatedAt < member.JoinedAt)
        {
            throw Forbidden();
        }
    }

    public async Task RequireMessageOwnerAsync(Guid user, Guid messageId, CancellationToken ct)
    {
        var message = await repository.MessageAsync(messageId, ct) ?? throw Forbidden();
        await RequireParticipantAsync(user, message.ConversationId, ct);
        if (message.SenderId != user || message.IsDeleted)
        {
            throw Forbidden();
        }
    }

    private static ApiException Forbidden()
    {
        return new ApiException(403, "FORBIDDEN", "You do not have permission to perform this operation.");
    }
}
