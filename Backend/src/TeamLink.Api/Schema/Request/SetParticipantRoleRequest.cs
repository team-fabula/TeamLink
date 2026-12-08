using System.ComponentModel.DataAnnotations;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Request;

public sealed record SetParticipantRoleRequest(
    [Required, EnumDataType(typeof(ConversationParticipantRole))] ConversationParticipantRole? Role
);
