import { useCallback, useEffect, useRef, useState } from 'react';

import type { ChatRealtimeEvent } from '@/features/chat/realtime-events';

const TYPING_INDICATOR_TIMEOUT_MS = 5000;

type TypingParticipant = {
    conversationId: string;
    userId: string;
};

function formatTypingIndicator(userIds: string[], participantNames: Record<string, string>) {
    const names = userIds
        .map((userId) => participantNames[userId])
        .filter((name): name is string => Boolean(name));
    if (names.length === 0) {
        return userIds.length === 1 ? 'Someone is typing...' : 'People are typing...';
    }
    if (names.length === 1 && userIds.length === 1) return `${names[0]} is typing...`;
    if (names.length === 1) return `${names[0]} and others are typing...`;
    if (names.length === 2) return `${names[0]} and ${names[1]} are typing...`;
    return `${names[0]}, ${names[1]}, and others are typing...`;
}

type Options = {
    conversationId: string | null;
    currentUserId: string | null;
    participantNames: Record<string, string>;
};

export function useTypingIndicators({ conversationId, currentUserId, participantNames }: Options) {
    const [typingParticipants, setTypingParticipants] = useState<TypingParticipant[]>([]);
    const typingTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());

    const handleTypingEvent = useCallback(
        (event: ChatRealtimeEvent) => {
            if (event.type !== 'Typing') return false;

            const eventConversationId = event.conversationId;
            const userId = event.payload.userId;
            if (
                !eventConversationId ||
                eventConversationId !== conversationId ||
                userId === currentUserId
            ) {
                return true;
            }

            const timerKey = `${eventConversationId}:${userId}`;
            const existingTimer = typingTimersRef.current.get(timerKey);
            if (existingTimer) clearTimeout(existingTimer);

            setTypingParticipants((current) =>
                current.some(
                    (participant) =>
                        participant.conversationId === eventConversationId && participant.userId === userId,
                )
                    ? current
                    : [...current, { conversationId: eventConversationId, userId }],
            );
            typingTimersRef.current.set(
                timerKey,
                setTimeout(() => {
                    typingTimersRef.current.delete(timerKey);
                    setTypingParticipants((current) =>
                        current.filter(
                            (participant) =>
                                participant.conversationId !== eventConversationId || participant.userId !== userId,
                        ),
                    );
                }, TYPING_INDICATOR_TIMEOUT_MS),
            );
            return true;
        },
        [conversationId, currentUserId],
    );

    useEffect(
        () => () => {
            for (const timer of typingTimersRef.current.values()) clearTimeout(timer);
            typingTimersRef.current.clear();
        },
        [],
    );

    const typingUserIds = typingParticipants
        .filter((participant) => participant.conversationId === conversationId)
        .map((participant) => participant.userId);

    return {
        typingText: typingUserIds.length
            ? formatTypingIndicator(typingUserIds, participantNames)
            : null,
        handleTypingEvent,
    };
}
