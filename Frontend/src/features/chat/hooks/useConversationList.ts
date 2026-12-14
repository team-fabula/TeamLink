import { useCallback, useEffect, useState } from 'react';

import { getConversations } from '@/api/conversations';
import type { Conversation, ParticipantRole } from '@/api/types';

export function useConversationList(enabled: boolean) {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const upsertConversation = useCallback((conversation: Conversation) => {
        setConversations((current) => [
            conversation,
            ...current.filter((item) => item.id !== conversation.id),
        ]);
        setError(null);
    }, []);

    const removeConversation = useCallback((conversationId: string) => {
        setConversations((current) => current.filter((item) => item.id !== conversationId));
    }, []);

    const updateLastMessage = useCallback((conversationId: string, content: string | null) => {
        setConversations((current) => {
            const conversation = current.find((item) => item.id === conversationId);
            if (!conversation) return current;

            const updatedConversation = {
                ...conversation,
                lastMessage: { content },
            };
            return [updatedConversation, ...current.filter((item) => item.id !== conversationId)];
        });
    }, []);

    const updateConversationRole = useCallback((conversationId: string, role: ParticipantRole) => {
        setConversations((current) =>
            current.map((conversation) =>
                conversation.id === conversationId ? { ...conversation, role } : conversation,
            ),
        );
    }, []);

    const recordMessage = useCallback(
        (conversationId: string, content: string | null, incrementUnread: boolean) => {
            setConversations((current) => {
                const conversation = current.find((item) => item.id === conversationId);
                if (!conversation) return current;

                const updatedConversation = {
                    ...conversation,
                    lastMessage: { content },
                    // Read events refresh the authoritative unread count from the API.
                    unreadCount: conversation.unreadCount + (incrementUnread ? 1 : 0),
                };
                return [updatedConversation, ...current.filter((item) => item.id !== conversationId)];
            });
        },
        [],
    );

    const refreshConversations = useCallback(async () => {
        // Used after lifecycle events whose payload does not include a full conversation preview.
        try {
            const latestConversations = await getConversations();
            setConversations(latestConversations);
            setError(null);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Could not refresh conversations.');
            throw cause;
        }
    }, []);

    useEffect(() => {
        if (!enabled) return;

        let cancelled = false;
        getConversations()
            .then((items) => {
                if (!cancelled) setConversations(items);
            })
            .catch((cause: unknown) => {
                if (cancelled) return;
                setError(cause instanceof Error ? cause.message : 'Could not load conversations.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [enabled]);

    return {
        conversations,
        loading,
        error,
        upsertConversation,
        removeConversation,
        updateLastMessage,
        updateConversationRole,
        recordMessage,
        refreshConversations,
    };
}
