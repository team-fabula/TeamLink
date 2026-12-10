namespace TeamLink.Api.Exceptions;

public static class ErrorCodes
{
    public const string ValidationError = "VALIDATION_ERROR";
    public const string EmailExists = "EMAIL_EXISTS";
    public const string InvalidCredentials = "INVALID_CREDENTIALS";
    public const string InvalidToken = "INVALID_TOKEN";
    public const string UserNotFound = "USER_NOT_FOUND";
    public const string ConversationNotFound = "CONVERSATION_NOT_FOUND";
    public const string Unauthorized = "UNAUTHORIZED";
    public const string Forbidden = "FORBIDDEN";
    public const string InternalError = "INTERNAL_ERROR";
    public const string MessageNotFound = "MESSAGE_NOT_FOUND";
    public const string MessageDeleted = "MESSAGE_DELETED";
    public const string SelfReferenceNotAllowed = "SELF_REFERENCE_NOT_ALLOWED";
    public const string ParticipantNotFound = "PARTICIPANT_NOT_FOUND";
    public const string GroupConversationRequired = "GROUP_CONVERSATION_REQUIRED";
    public const string LastAdminRequired = "LAST_ADMIN_REQUIRED";
    public const string ConcurrentUpdate = "CONCURRENT_UPDATE";
}
