import { useCallback } from 'react';

import type { Conversation, ParticipantRole, User } from '@/api/types';
import { useChatRealtime } from '@/features/chat/hooks/useChatRealtime';
import type { ChatRealtimeEvent } from '@/features/chat/realtime-events';

type Options = {
    enabled: boolean;
    currentUser: User | null;
    conversations: Conversation[];
    selectedConversationIdRef: { current: string | null };
    onSelectedConversationClosed: () => void;
    onConversationEvent: (event: ChatRealtimeEvent) => void;
    handleTypingEvent: (event: ChatRealtimeEvent) => boolean;
    refreshConversations: () => Promise<void>;
    reloadCurrentMessages: () => Promise<void>;
    reloadParticipants: (conversationId: string) => Promise<void>;
    recordMessage: (conversationId: string, content: string | null, incrementUnread: boolean) => void;
    removeConversation: (conversationId: string) => void;
    updateConversationRole: (conversationId: string, role: ParticipantRole) => void;
};

export function useMessagingRealtime({
    enabled,
    currentUser,
    conversations,
    selectedConversationIdRef,
    onSelectedConversationClosed,
    onConversationEvent,
    handleTypingEvent,
    refreshConversations,
    reloadCurrentMessages,
    reloadParticipants,
    recordMessage,
    removeConversation,
    updateConversationRole,
}: Options) {
    const handleEvent = useCallback(
        async (event: ChatRealtimeEvent) => {
            onConversationEvent(event);

            if (handleTypingEvent(event)) return;

            if (event.type === 'MessageSent' && event.conversationId) {
                if (!currentUser) {
                    await refreshConversations();
                    return;
                }

                const conversationExists = conversations.some(
                    (conversation) => conversation.id === event.conversationId,
                );
                if (!conversationExists) {
                    await refreshConversations();
                    return;
                }

                recordMessage(
                    event.conversationId,
                    event.payload.message.content,
                    event.payload.message.senderId !== currentUser.id,
                );
                return;
            }

            if (event.type === 'ParticipantRoleChanged' && event.conversationId) {
                if (!currentUser) {
                    await refreshConversations();
                } else if (event.payload.participantId === currentUser.id) {
                    updateConversationRole(event.conversationId, event.payload.newRole);
                }
                return;
            }

            if (
                event.conversationId &&
                (event.type === 'ParticipantAdded' ||
                    event.type === 'ParticipantLeft' ||
                    event.type === 'ParticipantRemoved')
            ) {
                const conversationId = event.conversationId;
                const currentUserLeft =
                    currentUser !== null &&
                    ((event.type === 'ParticipantLeft' && event.payload.actorId === currentUser.id) ||
                        (event.type === 'ParticipantRemoved' &&
                            event.payload.participantId === currentUser.id));

                if (currentUserLeft) {
                    removeConversation(conversationId);
                    if (selectedConversationIdRef.current === conversationId) {
                        selectedConversationIdRef.current = null;
                        onSelectedConversationClosed();
                    }
                    return;
                }

                const refreshTasks: Promise<unknown>[] = [];
                if (event.type === 'ParticipantAdded') {
                    refreshTasks.push(refreshConversations());
                }
                if (selectedConversationIdRef.current === conversationId) {
                    refreshTasks.push(reloadParticipants(conversationId));
                }
                await Promise.all(refreshTasks);
                return;
            }

            if (
                event.type === 'ConversationCreated' ||
                event.type === 'MessageEdited' ||
                event.type === 'MessageDeleted' ||
                event.type === 'MessagesRead'
            ) {
                await refreshConversations();
            }
        },
        [
            conversations,
            currentUser,
            handleTypingEvent,
            onConversationEvent,
            onSelectedConversationClosed,
            recordMessage,
            refreshConversations,
            reloadParticipants,
            removeConversation,
            selectedConversationIdRef,
            updateConversationRole,
        ],
    );

    const refreshAfterReconnect = useCallback(async () => {
        await Promise.all([refreshConversations(), reloadCurrentMessages()]);
    }, [refreshConversations, reloadCurrentMessages]);

    return useChatRealtime(enabled, handleEvent, refreshAfterReconnect);
}
