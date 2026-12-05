namespace TeamLink.Api.Exceptions;

public static class ErrorCodes
{
    public const string EmailExists = "EMAIL_EXISTS";
    public const string InvalidCredentials = "INVALID_CREDENTIALS";
    public const string InvalidToken = "INVALID_TOKEN";
    public const string UserNotFound = "USER_NOT_FOUND";
    public const string InvalidAvatar = "INVALID_AVATAR";
    public const string AvatarNotFound = "AVATAR_NOT_FOUND";
    public const string AvatarConflict = "AVATAR_CONFLICT";
    public const string Unauthorized = "UNAUTHORIZED";
    public const string Forbidden = "FORBIDDEN";
    public const string InternalError = "INTERNAL_ERROR";
}
