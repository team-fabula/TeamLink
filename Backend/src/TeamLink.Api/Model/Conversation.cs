using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;
using TeamLink.Api.Schema.Enum;

namespace TeamLink.Api.Model;

[Table("Conversations")]
[Index(nameof(LastMessageAt))]
[Index(nameof(PrivatePairKey), IsUnique = true)]
public sealed class Conversation
{
    [Key]
    public Guid Id { get; set; } = Guid.NewGuid();

    public ConversationType Type { get; set; }
    public string? Name { get; set; }
    public string? AvatarUrl { get; set; }
    public Guid? CreatedById { get; set; }
    public DateTime? LastMessageAt { get; set; }
    public DateTime CreatedAt { get; set; }

    [MaxLength(73)]
    public string? PrivatePairKey { get; set; }

    [ForeignKey(nameof(CreatedById))]
    [InverseProperty(nameof(User.CreatedConversations))]
    public User? CreatedBy { get; set; }

    [InverseProperty(nameof(ConversationParticipant.Conversation))]
    public ICollection<ConversationParticipant> Participants { get; } = [];

    [InverseProperty(nameof(Message.Conversation))]
    public ICollection<Message> Messages { get; } = [];

    [InverseProperty(nameof(PinnedMessage.Conversation))]
    public ICollection<PinnedMessage> PinnedMessages { get; } = [];

    [InverseProperty(nameof(Notification.Conversation))]
    public ICollection<Notification> Notifications { get; } = [];

    public static string BuildPrivatePairKey(Guid userA, Guid userB)
        => userA.CompareTo(userB) < 0 ? $"{userA}:{userB}" : $"{userB}:{userA}";
}
