namespace TeamLink.Api.Realtime;

internal static class RealtimeNames
{
    internal static string UserGroup(Guid userId) => $"user:{userId}";

    internal static string ConversationParticipantsCacheKey(Guid conversationId) =>
        $"realtime:conversation-participants:{conversationId:N}";

    internal static string TypingThrottleCacheKey(Guid userId, Guid conversationId) =>
        $"realtime:typing-throttle:{userId:N}:{conversationId:N}";
}
