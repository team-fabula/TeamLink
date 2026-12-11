using System.ComponentModel.DataAnnotations;

namespace TeamLink.Api.Schema.Settings;

public sealed class RealtimeSettings
{
    [Range(1, int.MaxValue)]
    public int TypingThrottleMilliseconds { get; set; }

    [Range(1, int.MaxValue)]
    public int ParticipantCacheSeconds { get; set; }
}
