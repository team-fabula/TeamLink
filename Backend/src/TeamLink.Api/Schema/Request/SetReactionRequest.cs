using System.ComponentModel.DataAnnotations;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Schema.Request;

public sealed record SetReactionRequest(
    [Required, EnumDataType(typeof(ReactionType))] ReactionType? ReactionType
);