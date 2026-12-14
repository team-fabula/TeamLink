import { useCallback, useLayoutEffect, useRef } from 'react';

import { namesById, updateUserReaction } from '@/features/chat/message-utils';
import { useConversationHistory } from '@/features/chat/hooks/useConversationHistory';
import { useConversationMessageActions } from '@/features/chat/hooks/useConversationMessageActions';
import { useConversationParticipants } from '@/features/chat/hooks/useConversationParticipants';
import { usePinnedMessages } from '@/features/chat/hooks/usePinnedMessages';
import type { ChatRealtimeEvent } from '@/features/chat/realtime-events';

export function useConversationMessages(conversationId: string | null, enabled: boolean) {
    const activeConversationIdRef = useRef(conversationId);
    useLayoutEffect(() => {
        activeConversationIdRef.current = conversationId;
    }, [conversationId]);

    const history = useConversationHistory(conversationId, enabled);
    const participants = useConversationParticipants(conversationId, enabled);
    const pinnedMessages = usePinnedMessages(conversationId, enabled);
    const actions = useConversationMessageActions({
        conversationId,
        enabled,
        appendMessage: history.appendConversationMessage,
        updateMessage: history.updateMessage,
        setMessagePinned: pinnedMessages.setMessagePinned,
        clearHistoryError: history.clearHistoryError,
    });

    const participantNames = namesById(participants.participants);

    const handleRealtimeEvent = useCallback(
        (event: ChatRealtimeEvent) => {
            const eventConversationId = event.conversationId;
            if (!eventConversationId || activeConversationIdRef.current !== eventConversationId) {
                return;
            }

            switch (event.type) {
                case 'MessageSent':
                    history.appendConversationMessage(eventConversationId, event.payload.message);
                    break;
                case 'MessageEdited':
                    history.updateMessage(eventConversationId, event.payload.messageId, (message) => ({
                        ...message,
                        content: event.payload.content,
                        editedAt: event.payload.editedAt,
                    }));
                    break;
                case 'MessageDeleted':
                    history.updateMessage(eventConversationId, event.payload.messageId, (message) => ({
                        ...message,
                        content: null,
                        isDeleted: true,
                        isPinned: false,
                    }));
                    pinnedMessages.setMessagePinned(eventConversationId, event.payload.messageId, false);
                    break;
                case 'ReactionChanged':
                    history.updateMessage(eventConversationId, event.payload.messageId, (message) => ({
                        ...message,
                        reactions: updateUserReaction(
                            message.reactions,
                            event.payload.userId,
                            event.payload.reaction,
                        ),
                    }));
                    break;
                case 'PinChanged':
                    history.updateMessage(eventConversationId, event.payload.messageId, (message) => ({
                        ...message,
                        isPinned: event.payload.isPinned,
                    }));
                    pinnedMessages.setMessagePinned(
                        eventConversationId,
                        event.payload.messageId,
                        event.payload.isPinned,
                    );
                    break;
                case 'ParticipantRoleChanged':
                    participants.updateParticipantRole(
                        eventConversationId,
                        event.payload.participantId,
                        event.payload.newRole,
                    );
                    break;
                default:
                    break;
            }
        },
        [history, participants, pinnedMessages],
    );

    return {
        messages: history.messages,
        pinnedCount: pinnedMessages.pinnedCount,
        pinnedCountError: pinnedMessages.pinnedCountError,
        participants: participants.participants,
        participantNames,
        participantsLoading: participants.participantsLoading,
        participantsError: participants.participantsError,
        loadingMessages: history.loadingMessages,
        messageError: history.messageError,
        olderCursor: history.olderCursor,
        loadingOlder: history.loadingOlder,
        olderError: history.olderError,
        loadOlder: history.loadOlder,
        sending: actions.sending,
        sendError: actions.sendError,
        sendMessage: actions.sendMessage,
        changeMessageReaction: actions.changeMessageReaction,
        changeMessagePin: actions.changeMessagePin,
        deleteConversationMessage: actions.deleteConversationMessage,
        editConversationMessage: actions.editConversationMessage,
        clearSendError: actions.clearSendError,
        updateParticipantRole: participants.updateParticipantRole,
        removeConversationParticipant: participants.removeConversationParticipant,
        reloadParticipants: participants.reloadParticipants,
        handleRealtimeEvent,
        reloadCurrentMessages: history.reloadCurrentMessages,
    };
}
