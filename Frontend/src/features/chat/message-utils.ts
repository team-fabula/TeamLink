import type { HistoryCursor } from '@/api/conversations';
import type { Message, MessagePage, MessageReaction, Participant, ReactionType } from '@/api/types';

export function appendMessage(messages: Message[], message: Message) {
    if (messages.some((item) => item.id === message.id)) return messages;
    return [...messages, message];
}

export function mergeMessageHistory(history: Message[], current: Message[]) {
    const historyIds = new Set(history.map((message) => message.id));
    return [...history, ...current.filter((message) => !historyIds.has(message.id))];
}

export function updateUserReaction(
    reactions: MessageReaction[],
    userId: string,
    reactionType: ReactionType | null,
) {
    const otherReactions = reactions.filter((reaction) => reaction.userId !== userId);
    return reactionType ? [...otherReactions, { userId, reactionType }] : otherReactions;
}

export function namesById(participants: Participant[]) {
    return Object.fromEntries(
        participants.map((participant) => [
            participant.userId,
            `${participant.firstName} ${participant.lastName}`,
        ]),
    );
}

export function cursorOf(page: MessagePage): HistoryCursor | null {
    return page.nextBeforeCreatedAt && page.nextBeforeId
        ? { before: page.nextBeforeCreatedAt, beforeId: page.nextBeforeId }
        : null;
}
