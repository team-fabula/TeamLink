import { useEffect, useRef } from 'react';

import { markConversationRead } from '@/api/conversations';
import type { Message } from '@/api/types';

const READ_MARK_INTERVAL_MS = 750;

type ReadPosition = {
    conversationId: string;
    messageId: string;
};

type ReadPositionQueue = {
    visibleConversationId: string | null;
    pending: ReadPosition | null;
    lastReadMessageIds: Map<string, string>;
    timer: ReturnType<typeof setTimeout> | null;
    inFlight: boolean;
    lastRequestAt: number;
};

function scheduleReadPosition(queue: ReadPositionQueue) {
    if (queue.timer || queue.inFlight) return;

    const delay = Math.max(0, READ_MARK_INTERVAL_MS - (Date.now() - queue.lastRequestAt));
    queue.timer = setTimeout(() => {
        queue.timer = null;
        const pendingRead = queue.pending;
        if (!pendingRead) return;
        if (queue.visibleConversationId !== pendingRead.conversationId) {
            queue.pending = null;
            return;
        }
        if (queue.lastReadMessageIds.get(pendingRead.conversationId) === pendingRead.messageId) {
            queue.pending = null;
            return;
        }

        queue.pending = null;
        queue.inFlight = true;
        queue.lastRequestAt = Date.now();
        void markConversationRead(pendingRead.conversationId, pendingRead.messageId)
            .then(() => {
                queue.lastReadMessageIds.set(pendingRead.conversationId, pendingRead.messageId);
            })
            .catch((cause: unknown) => {
                console.error('Could not mark the conversation as read.', cause);
            })
            .finally(() => {
                queue.inFlight = false;
                if (
                    queue.pending?.conversationId === pendingRead.conversationId &&
                    queue.pending.messageId === pendingRead.messageId
                ) {
                    queue.pending = null;
                }
                if (queue.pending) scheduleReadPosition(queue);
            });
    }, delay);
}

type Options = {
    conversationId: string | null;
    messages: Message[];
    enabled: boolean;
    visible: boolean;
    loading: boolean;
    error: string | null;
};

export function useConversationReadTracking({
    conversationId,
    messages,
    enabled,
    visible,
    loading,
    error,
}: Options) {
    const queueRef = useRef<ReadPositionQueue>({
        visibleConversationId: null,
        pending: null,
        lastReadMessageIds: new Map(),
        timer: null,
        inFlight: false,
        lastRequestAt: 0,
    });

    useEffect(() => {
        const queue = queueRef.current;
        const visibleConversationId = visible ? conversationId : null;
        queue.visibleConversationId = visibleConversationId;

        if (!visibleConversationId || !enabled || loading || error) {
            queue.pending = null;
            if (queue.timer) {
                clearTimeout(queue.timer);
                queue.timer = null;
            }
            return;
        }

        const latestMessage = messages[messages.length - 1];
        if (!latestMessage) return;

        queue.pending = {
            conversationId: visibleConversationId,
            messageId: latestMessage.id,
        };
        scheduleReadPosition(queue);
    }, [conversationId, enabled, error, loading, messages, visible]);

    useEffect(
        () => () => {
            const queue = queueRef.current;
            if (queue.timer) clearTimeout(queue.timer);
        },
        [],
    );
}
