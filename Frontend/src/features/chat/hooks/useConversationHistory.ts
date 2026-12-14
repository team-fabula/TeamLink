import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { type HistoryCursor, getMessageHistory } from '@/api/conversations';
import type { Message, MessagePage } from '@/api/types';
import { appendMessage, cursorOf, mergeMessageHistory } from '@/features/chat/message-utils';

type MessagesState = {
    conversationId: string | null;
    messages: Message[];
};

type HistoryState = {
    conversationId: string | null;
    loading: boolean;
    error: string | null;
    olderCursor: HistoryCursor | null;
    loadingOlder: boolean;
    olderError: string | null;
};

function orderedMessages(page: MessagePage) {
    return [...page.items].reverse();
}

export function useConversationHistory(conversationId: string | null, enabled: boolean) {
    const [messagesState, setMessagesState] = useState<MessagesState>({
        conversationId: null,
        messages: [],
    });
    const [historyState, setHistoryState] = useState<HistoryState>({
        conversationId: null,
        loading: false,
        error: null,
        olderCursor: null,
        loadingOlder: false,
        olderError: null,
    });
    const activeConversationIdRef = useRef(conversationId);
    const loadingOlderConversationIdRef = useRef<string | null>(null);
    useLayoutEffect(() => {
        activeConversationIdRef.current = conversationId;
    }, [conversationId]);

    const activeHistory = historyState.conversationId === conversationId ? historyState : null;
    const messages = messagesState.conversationId === conversationId ? messagesState.messages : [];

    useEffect(() => {
        if (!enabled || !conversationId) return;

        let active = true;
        setHistoryState({
            conversationId,
            loading: true,
            error: null,
            olderCursor: null,
            loadingOlder: false,
            olderError: null,
        });

        getMessageHistory(conversationId)
            .then((page) => {
                if (!active) return;
                // API pages arrive newest-first; the message list renders oldest-first.
                const history = orderedMessages(page);
                setMessagesState((current) => ({
                    conversationId,
                    messages: mergeMessageHistory(
                        history,
                        current.conversationId === conversationId ? current.messages : [],
                    ),
                }));
                setHistoryState((current) =>
                    current.conversationId === conversationId
                        ? { ...current, olderCursor: cursorOf(page) }
                        : current,
                );
            })
            .catch((cause: unknown) => {
                if (!active) return;
                setHistoryState((current) =>
                    current.conversationId === conversationId
                        ? {
                            ...current,
                            error: cause instanceof Error ? cause.message : 'Could not load messages.',
                        }
                        : current,
                );
            })
            .finally(() => {
                if (!active) return;
                setHistoryState((current) =>
                    current.conversationId === conversationId ? { ...current, loading: false } : current,
                );
            });

        return () => {
            active = false;
        };
    }, [conversationId, enabled]);

    const loadOlder = useCallback(async () => {
        const activeConversationId = activeConversationIdRef.current;
        const cursor =
            historyState.conversationId === activeConversationId ? historyState.olderCursor : null;
        if (
            !enabled ||
            !activeConversationId ||
            !cursor ||
            loadingOlderConversationIdRef.current === activeConversationId
        ) {
            return;
        }

        loadingOlderConversationIdRef.current = activeConversationId;
        setHistoryState((current) =>
            current.conversationId === activeConversationId
                ? { ...current, loadingOlder: true, olderError: null }
                : current,
        );

        try {
            const page = await getMessageHistory(activeConversationId, cursor);
            if (activeConversationIdRef.current !== activeConversationId) return;

            const older = orderedMessages(page);
            setMessagesState((current) => {
                const currentMessages =
                    current.conversationId === activeConversationId ? current.messages : [];
                // A realtime message may already be present in the page being prepended.
                const knownIds = new Set(currentMessages.map((message) => message.id));
                const newMessages = older.filter((message) => !knownIds.has(message.id));
                if (newMessages.length === 0) return current;

                return {
                    conversationId: activeConversationId,
                    messages: [...newMessages, ...currentMessages],
                };
            });
            setHistoryState((current) =>
                current.conversationId === activeConversationId
                    ? { ...current, olderCursor: cursorOf(page) }
                    : current,
            );
        } catch (cause) {
            if (activeConversationIdRef.current === activeConversationId) {
                setHistoryState((current) =>
                    current.conversationId === activeConversationId
                        ? {
                            ...current,
                            olderError:
                                cause instanceof Error ? cause.message : 'Could not load older messages.',
                        }
                        : current,
                );
            }
        } finally {
            if (loadingOlderConversationIdRef.current === activeConversationId) {
                loadingOlderConversationIdRef.current = null;
            }
            setHistoryState((current) =>
                current.conversationId === activeConversationId
                    ? { ...current, loadingOlder: false }
                    : current,
            );
        }
    }, [enabled, historyState]);

    const reloadCurrentMessages = useCallback(async () => {
        const activeConversationId = activeConversationIdRef.current;
        if (!enabled || !activeConversationId) return;

        try {
            const page = await getMessageHistory(activeConversationId);
            if (activeConversationIdRef.current !== activeConversationId) return;
            const history = orderedMessages(page);
            setMessagesState((current) => ({
                conversationId: activeConversationId,
                messages: mergeMessageHistory(
                    history,
                    current.conversationId === activeConversationId ? current.messages : [],
                ),
            }));
            setHistoryState((current) =>
                current.conversationId === activeConversationId
                    ? { ...current, olderCursor: cursorOf(page), error: null }
                    : current,
            );
        } catch (cause) {
            if (activeConversationIdRef.current === activeConversationId) {
                setHistoryState((current) =>
                    current.conversationId === activeConversationId
                        ? {
                            ...current,
                            error: cause instanceof Error ? cause.message : 'Could not reload messages.',
                        }
                        : current,
                );
            }
            throw cause;
        }
    }, [enabled]);

    const appendConversationMessage = useCallback(
        (targetConversationId: string, message: Message) => {
            setMessagesState((current) => {
                const currentMessages =
                    current.conversationId === targetConversationId ? current.messages : [];
                return {
                    conversationId: targetConversationId,
                    messages: appendMessage(currentMessages, message),
                };
            });
        },
        [],
    );

    const updateMessage = useCallback(
        (targetConversationId: string, messageId: string, update: (message: Message) => Message) => {
            setMessagesState((current) =>
                current.conversationId !== targetConversationId
                    ? current
                    : {
                        ...current,
                        messages: current.messages.map((message) =>
                            message.id === messageId ? update(message) : message,
                        ),
                    },
            );
        },
        [],
    );

    const clearHistoryError = useCallback((targetConversationId: string) => {
        setHistoryState((current) =>
            current.conversationId === targetConversationId ? { ...current, error: null } : current,
        );
    }, []);

    return {
        messages,
        loadingMessages: Boolean(
            enabled && conversationId && (!activeHistory || activeHistory.loading),
        ),
        messageError: activeHistory?.error ?? null,
        olderCursor: activeHistory?.olderCursor ?? null,
        loadingOlder: activeHistory?.loadingOlder ?? false,
        olderError: activeHistory?.olderError ?? null,
        loadOlder,
        reloadCurrentMessages,
        appendConversationMessage,
        updateMessage,
        clearHistoryError,
    };
}
