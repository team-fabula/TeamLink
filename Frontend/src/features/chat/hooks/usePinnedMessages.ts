import { useCallback, useEffect, useRef, useState } from 'react';

import { getPinnedMessages } from '@/api/conversations';

type PinnedMessagesState = {
    conversationId: string | null;
    ids: string[];
    loading: boolean;
    error: string | null;
    overrides: Record<string, boolean>;
};

function updatePinnedIds(ids: string[], messageId: string, isPinned: boolean) {
    if (isPinned) return ids.includes(messageId) ? ids : [...ids, messageId];
    return ids.filter((id) => id !== messageId);
}

function updatePinnedMessages(
    current: PinnedMessagesState,
    messageId: string,
    isPinned: boolean,
): PinnedMessagesState {
    return {
        ...current,
        ids: updatePinnedIds(current.ids, messageId, isPinned),
        overrides: current.loading
            ? { ...current.overrides, [messageId]: isPinned }
            : current.overrides,
    };
}

export function usePinnedMessages(conversationId: string | null, enabled: boolean) {
    const [pinnedState, setPinnedState] = useState<PinnedMessagesState>({
        conversationId: null,
        ids: [],
        loading: false,
        error: null,
        overrides: {},
    });
    const loadingConversationIdRef = useRef<string | null>(null);

    const pinnedMessageIds = pinnedState.conversationId === conversationId ? pinnedState.ids : [];
    const pinnedCountError = pinnedState.conversationId === conversationId ? pinnedState.error : null;

    useEffect(() => {
        if (!enabled || !conversationId) return;

        let active = true;
        loadingConversationIdRef.current = conversationId;

        getPinnedMessages(conversationId)
            .then((pinnedMessages) => {
                if (!active) return;
                setPinnedState((current) => {
                    const selectedState =
                        current.conversationId === conversationId
                            ? current
                            : {
                                conversationId,
                                ids: [],
                                loading: true,
                                error: null,
                                overrides: {},
                            };
                    const ids = pinnedMessages.map((message) => message.id);
                    const reconciledIds = Object.entries(selectedState.overrides).reduce(
                        (result, [messageId, isPinned]) => updatePinnedIds(result, messageId, isPinned),
                        ids,
                    );
                    return {
                        ...selectedState,
                        ids: reconciledIds,
                        loading: false,
                        error: null,
                        overrides: {},
                    };
                });
            })
            .catch((cause: unknown) => {
                if (!active) return;
                setPinnedState((current) =>
                    current.conversationId === conversationId
                        ? {
                            ...current,
                            loading: false,
                            error: cause instanceof Error ? cause.message : 'Could not load pinned messages.',
                        }
                        : {
                            conversationId,
                            ids: [],
                            loading: false,
                            error: cause instanceof Error ? cause.message : 'Could not load pinned messages.',
                            overrides: {},
                        },
                );
            })
            .finally(() => {
                if (loadingConversationIdRef.current === conversationId) {
                    loadingConversationIdRef.current = null;
                }
            });

        return () => {
            active = false;
            if (loadingConversationIdRef.current === conversationId) {
                loadingConversationIdRef.current = null;
            }
        };
    }, [conversationId, enabled]);

    const setMessagePinned = useCallback(
        (targetConversationId: string, messageId: string, isPinned: boolean) => {
            setPinnedState((current) => {
                const selectedState =
                    current.conversationId === targetConversationId
                        ? current
                        : {
                            conversationId: targetConversationId,
                            ids: [],
                            loading: loadingConversationIdRef.current === targetConversationId,
                            error: null,
                            overrides: {},
                        };
                return updatePinnedMessages(selectedState, messageId, isPinned);
            });
        },
        [],
    );

    return {
        pinnedCount: pinnedMessageIds.length,
        pinnedCountError,
        setMessagePinned,
    };
}
