import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import {
    deleteMessage as deleteMessageRequest,
    editMessage as editMessageRequest,
    pinMessage as pinMessageRequest,
    removeMessageReaction as removeMessageReactionRequest,
    sendMessage as sendMessageRequest,
    setMessageReaction as setMessageReactionRequest,
    unpinMessage as unpinMessageRequest,
} from '@/api/conversations';
import type { Message, ReactionType } from '@/api/types';
import { updateUserReaction } from '@/features/chat/message-utils';

type SendState = {
    conversationId: string | null;
    sending: boolean;
    error: string | null;
};

type Options = {
    conversationId: string | null;
    enabled: boolean;
    appendMessage: (conversationId: string, message: Message) => void;
    updateMessage: (
        conversationId: string,
        messageId: string,
        update: (message: Message) => Message,
    ) => void;
    setMessagePinned: (conversationId: string, messageId: string, isPinned: boolean) => void;
    clearHistoryError: (conversationId: string) => void;
};

export function useConversationMessageActions({
    conversationId,
    enabled,
    appendMessage,
    updateMessage,
    setMessagePinned,
    clearHistoryError,
}: Options) {
    const [sendState, setSendState] = useState<SendState>({
        conversationId: null,
        sending: false,
        error: null,
    });
    const activeConversationIdRef = useRef(conversationId);
    const sendingConversationIdRef = useRef<string | null>(null);
    useLayoutEffect(() => {
        activeConversationIdRef.current = conversationId;
    }, [conversationId]);

    useEffect(() => {
        setSendState((current) => (current.error ? { ...current, error: null } : current));
    }, [conversationId]);

    const clearSendError = useCallback(() => {
        const activeConversationId = activeConversationIdRef.current;
        setSendState((current) =>
            current.conversationId === activeConversationId ? { ...current, error: null } : current,
        );
    }, []);

    const changeMessageReaction = useCallback(
        async (targetMessageId: string, reactionType: ReactionType | null, userId: string | null) => {
            const activeConversationId = activeConversationIdRef.current;
            if (!enabled || !activeConversationId) {
                throw new Error('No active conversation is selected.');
            }
            if (!userId) {
                throw new Error('Sign in before reacting to messages.');
            }

            if (reactionType) {
                await setMessageReactionRequest(activeConversationId, targetMessageId, reactionType);
            } else {
                await removeMessageReactionRequest(activeConversationId, targetMessageId);
            }

            if (activeConversationIdRef.current !== activeConversationId) return;
            updateMessage(activeConversationId, targetMessageId, (message) => ({
                ...message,
                reactions: updateUserReaction(message.reactions, userId, reactionType),
            }));
        },
        [enabled, updateMessage],
    );

    const changeMessagePin = useCallback(
        async (targetMessageId: string, isPinned: boolean) => {
            const activeConversationId = activeConversationIdRef.current;
            if (!enabled || !activeConversationId) {
                throw new Error('No active conversation is selected.');
            }

            if (isPinned) {
                await pinMessageRequest(activeConversationId, targetMessageId);
            } else {
                await unpinMessageRequest(activeConversationId, targetMessageId);
            }

            if (activeConversationIdRef.current !== activeConversationId) return;
            updateMessage(activeConversationId, targetMessageId, (message) => ({
                ...message,
                isPinned,
            }));
            setMessagePinned(activeConversationId, targetMessageId, isPinned);
        },
        [enabled, setMessagePinned, updateMessage],
    );

    const deleteConversationMessage = useCallback(
        async (targetMessageId: string) => {
            const activeConversationId = activeConversationIdRef.current;
            if (!enabled || !activeConversationId) {
                throw new Error('No active conversation is selected.');
            }

            await deleteMessageRequest(activeConversationId, targetMessageId);

            if (activeConversationIdRef.current !== activeConversationId) return;
            updateMessage(activeConversationId, targetMessageId, (message) => ({
                ...message,
                content: null,
                isDeleted: true,
                isPinned: false,
            }));
            setMessagePinned(activeConversationId, targetMessageId, false);
        },
        [enabled, setMessagePinned, updateMessage],
    );

    const editConversationMessage = useCallback(
        async (targetMessageId: string, content: string) => {
            const activeConversationId = activeConversationIdRef.current;
            if (!enabled || !activeConversationId) {
                throw new Error('No active conversation is selected.');
            }

            const updatedMessage = await editMessageRequest(
                activeConversationId,
                targetMessageId,
                content,
            );

            if (activeConversationIdRef.current !== activeConversationId) return;
            updateMessage(activeConversationId, targetMessageId, (message) => ({
                ...message,
                content: updatedMessage.content,
                editedAt: updatedMessage.editedAt,
            }));
        },
        [enabled, updateMessage],
    );

    const sendMessage = useCallback(
        async (content: string): Promise<Message | null> => {
            const activeConversationId = activeConversationIdRef.current;
            const trimmedContent = content.trim();
            if (
                !enabled ||
                !activeConversationId ||
                !trimmedContent ||
                sendingConversationIdRef.current !== null
            ) {
                return null;
            }

            sendingConversationIdRef.current = activeConversationId;
            setSendState({
                conversationId: activeConversationId,
                sending: true,
                error: null,
            });

            try {
                const message = await sendMessageRequest(activeConversationId, trimmedContent);
                if (activeConversationIdRef.current === activeConversationId) {
                    // The server also broadcasts this message through SignalR; appendMessage deduplicates it.
                    appendMessage(activeConversationId, message);
                    clearHistoryError(activeConversationId);
                }
                return message;
            } catch (cause) {
                if (activeConversationIdRef.current === activeConversationId) {
                    setSendState((current) =>
                        current.conversationId === activeConversationId
                            ? {
                                ...current,
                                error: cause instanceof Error ? cause.message : 'Could not send the message.',
                            }
                            : current,
                    );
                }
                return null;
            } finally {
                if (sendingConversationIdRef.current === activeConversationId) {
                    sendingConversationIdRef.current = null;
                }
                setSendState((current) => ({ ...current, sending: false }));
            }
        },
        [appendMessage, clearHistoryError, enabled],
    );

    return {
        sending: sendState.sending,
        sendError: sendState.conversationId === conversationId ? sendState.error : null,
        sendMessage,
        changeMessageReaction,
        changeMessagePin,
        deleteConversationMessage,
        editConversationMessage,
        clearSendError,
    };
}
