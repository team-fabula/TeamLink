import { useCallback, useEffect, useRef, useState } from 'react';
import { Redirect } from 'expo-router';
import { BackHandler, Platform, useWindowDimensions, View } from 'react-native';

import { getCurrentUser } from '@/api/users';
import {
    addParticipants as addParticipantsRequest,
    leaveConversation,
    removeParticipant as removeParticipantRequest,
    setParticipantRole,
} from '@/api/conversations';
import type { Conversation, Message, ParticipantRole, User } from '@/api/types';
import {
    ConversationDetailsPanel,
    ConversationHeader,
    ConversationSidebar,
    NavigationRail,
} from '@/components/application/ConversationPanels';
import { PreviewDialog } from '@/components/application/PreviewDialog';
import { MessageComposer, MessageList } from '@/components/application/MessageArea';
import { Text } from '@/components/ui/text';

import { useSession } from '@/features/auth/useSession';
import { useConversationList } from '@/features/chat/hooks/useConversationList';
import { useConversationMessages } from '@/features/chat/hooks/useConversationMessages';
import { useConversationReadTracking } from '@/features/chat/hooks/useConversationReadTracking';
import { useMessagingRealtime } from '@/features/chat/hooks/useMessagingRealtime';
import { useTypingIndicators } from '@/features/chat/hooks/useTypingIndicators';
import { getInitials } from '@/lib/initials';

type ActiveModal = 'create' | 'addParticipants' | 'search' | 'pinned' | 'profile' | null;
type MobileView = 'chat' | 'inbox' | 'details';

export default function Messaging() {
    const session = useSession();
    const { width } = useWindowDimensions();
    const [mobileView, setMobileView] = useState<MobileView>('inbox');
    const [activeModal, setActiveModal] = useState<ActiveModal>(null);
    const [messageNavigationTargetId, setMessageNavigationTargetId] = useState<string | null>(null);
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [profileUserId, setProfileUserId] = useState<string | null>(null);
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
    const selectedConversationIdRef = useRef<string | null>(null);
    const {
        conversations,
        loading: loadingConversations,
        error: conversationError,
        upsertConversation,
        removeConversation,
        updateLastMessage,
        updateConversationRole,
        recordMessage,
        refreshConversations,
    } = useConversationList(session === 'signedIn');
    const {
        messages,
        pinnedCount,
        pinnedCountError,
        participants,
        participantNames,
        participantsLoading,
        participantsError,
        loadingMessages,
        messageError,
        olderCursor,
        loadingOlder,
        olderError,
        loadOlder,
        sending,
        sendError,
        sendMessage,
        changeMessageReaction,
        changeMessagePin,
        deleteConversationMessage,
        editConversationMessage,
        clearSendError,
        updateParticipantRole,
        removeConversationParticipant,
        reloadParticipants,
        handleRealtimeEvent,
        reloadCurrentMessages,
    } = useConversationMessages(selectedConversationId, session === 'signedIn');
    const { typingText, handleTypingEvent } = useTypingIndicators({
        conversationId: selectedConversationId,
        currentUserId: currentUser?.id ?? null,
        participantNames,
    });
    const onSelectedConversationClosed = useCallback(() => {
        setSelectedConversationId(null);
        setMobileView('inbox');
    }, []);
    const sendTyping = useMessagingRealtime({
        enabled: session === 'signedIn',
        currentUser,
        conversations,
        selectedConversationIdRef,
        onSelectedConversationClosed,
        onConversationEvent: handleRealtimeEvent,
        handleTypingEvent,
        refreshConversations,
        reloadCurrentMessages,
        reloadParticipants,
        recordMessage,
        removeConversation,
        updateConversationRole,
    });
    const selectedConversation =
        conversations.find((conversation) => conversation.id === selectedConversationId) ?? null;
    const isConversationVisible =
        width >= 1280 || (width >= 768 ? mobileView !== 'details' : mobileView === 'chat');
    useConversationReadTracking({
        conversationId: selectedConversationId,
        messages,
        enabled: session === 'signedIn',
        visible: isConversationVisible && activeModal === null,
        loading: loadingMessages,
        error: messageError,
    });
    const initials = getInitials(
        currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : null,
    );

    const handleMessageSent = useCallback(
        (message: Message) => {
            if (!selectedConversation) return;
            updateLastMessage(selectedConversation.id, message.content);
        },
        [selectedConversation, updateLastMessage],
    );

    const closeModal = useCallback(() => {
        setActiveModal(null);
        setProfileUserId(null);
    }, []);

    const openMessageFromSummary = useCallback(
        (messageId: string) => {
            closeModal();
            setMessageNavigationTargetId(messageId);
        },
        [closeModal],
    );
    const clearMessageNavigationTarget = useCallback(() => {
        setMessageNavigationTargetId(null);
    }, []);

    const openUserProfile = useCallback((userId: string) => {
        setProfileUserId(userId);
        setActiveModal('profile');
    }, []);

    const changeParticipantRole = useCallback(
        async (participantId: string, role: ParticipantRole) => {
            if (!selectedConversation) {
                throw new Error('Select a conversation before changing participant roles.');
            }

            await setParticipantRole(selectedConversation.id, participantId, role);
            updateParticipantRole(selectedConversation.id, participantId, role);
        },
        [selectedConversation, updateParticipantRole],
    );

    useEffect(() => {
        if (session !== 'signedIn') return;

        let cancelled = false;
        getCurrentUser()
            .then((user) => {
                if (!cancelled) setCurrentUser(user);
            })
            .catch((cause: unknown) => {
                if (cancelled) return;
                console.error('Could not load the current user profile.', cause);
            });

        return () => {
            cancelled = true;
        };
    }, [session]);

    const openConversation = useCallback((conversationId: string) => {
        selectedConversationIdRef.current = conversationId;
        setSelectedConversationId(conversationId);
        setMobileView('chat');
    }, []);

    const leaveSelectedGroup = useCallback(async () => {
        if (!selectedConversation || selectedConversation.type !== 'GROUP') {
            throw new Error('Select a group conversation before leaving.');
        }

        await leaveConversation(selectedConversation.id);
        removeConversation(selectedConversation.id);

        if (selectedConversationIdRef.current === selectedConversation.id) {
            selectedConversationIdRef.current = null;
            setSelectedConversationId(null);
            setMobileView('inbox');
        }
    }, [removeConversation, selectedConversation]);

    const removeGroupParticipant = useCallback(
        async (participantId: string) => {
            if (!selectedConversation || selectedConversation.type !== 'GROUP') {
                throw new Error('Select a group conversation before removing a participant.');
            }

            await removeParticipantRequest(selectedConversation.id, participantId);
            removeConversationParticipant(selectedConversation.id, participantId);
        },
        [removeConversationParticipant, selectedConversation],
    );

    const addGroupParticipants = useCallback(
        async (participantIds: string[]) => {
            if (!selectedConversation || selectedConversation.type !== 'GROUP') {
                throw new Error('Select a group conversation before adding participants.');
            }

            await addParticipantsRequest(selectedConversation.id, participantIds);
            await reloadParticipants(selectedConversation.id);
        },
        [reloadParticipants, selectedConversation],
    );

    const handleConversationCreated = useCallback(
        (conversation: Conversation) => {
            upsertConversation(conversation);
            openConversation(conversation.id);
            closeModal();
        },
        [closeModal, openConversation, upsertConversation],
    );

    useEffect(() => {
        if (Platform.OS !== 'android') return;

        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            if (activeModal) {
                closeModal();
                return true;
            }

            if (mobileView === 'details') {
                setMobileView('chat');
                return true;
            }

            if (mobileView === 'chat') {
                setMobileView('inbox');
                return true;
            }

            return false;
        });

        return () => subscription.remove();
    }, [activeModal, closeModal, mobileView]);

    if (session === 'checking') return null;
    if (session === 'signedOut') return <Redirect href="/login" />;

    return (
        <View className="relative mx-auto flex-1 w-full flex-row overflow-hidden bg-background">
            <NavigationRail className="hidden w-[72px] md:flex" initials={initials} />

            <ConversationSidebar
                className="hidden w-[320px] my-4 rounded-lg md:flex"
                conversations={conversations}
                selectedConversationId={selectedConversationId}
                loading={loadingConversations}
                error={conversationError}
                onCreateConversation={() => setActiveModal('create')}
                onSelectConversation={openConversation}
            />

            {mobileView === 'inbox' ? (
                <View className="absolute inset-0 z-40 flex-row bg-background md:hidden">
                    <NavigationRail className="h-full w-[64px]" initials={initials} />
                    <ConversationSidebar
                        className="min-w-0 flex-1"
                        conversations={conversations}
                        selectedConversationId={selectedConversationId}
                        loading={loadingConversations}
                        error={conversationError}
                        onCreateConversation={() => setActiveModal('create')}
                        onSelectConversation={openConversation}
                    />
                </View>
            ) : null}

            <View
                className={`min-w-0 flex-1 flex-col ${mobileView === 'chat' ? 'flex' : 'hidden md:flex'}`}
            >
                {selectedConversation ? (
                    <>
                        <ConversationHeader
                            conversation={selectedConversation}
                            pinnedCount={pinnedCount}
                            pinnedCountError={pinnedCountError}
                            onBack={() => setMobileView('inbox')}
                            onSearch={() => setActiveModal('search')}
                            onShowPinned={() => setActiveModal('pinned')}
                            onShowDetails={() => setMobileView('details')}
                        />
                        <MessageList
                            key={`messages-${selectedConversation.id}`}
                            messages={messages}
                            currentUserId={currentUser?.id ?? null}
                            participantNames={participantNames}
                            loading={loadingMessages}
                            error={messageError}
                            olderCursor={olderCursor}
                            loadingOlder={loadingOlder}
                            olderError={olderError}
                            messageNavigationTargetId={messageNavigationTargetId}
                            onLoadOlder={loadOlder}
                            onMessageNavigationHandled={clearMessageNavigationTarget}
                            onChangeReaction={(messageId, reactionType) =>
                                changeMessageReaction(messageId, reactionType, currentUser?.id ?? null)
                            }
                            onSetMessagePinned={changeMessagePin}
                            onDeleteMessage={deleteConversationMessage}
                            onEditMessage={editConversationMessage}
                        />
                        <MessageComposer
                            key={`composer-${selectedConversation.id}`}
                            conversationName={selectedConversation.name ?? 'Conversation'}
                            sending={sending}
                            sendError={sendError}
                            typingText={typingText}
                            onSendMessage={sendMessage}
                            onMessageSent={handleMessageSent}
                            onClearSendError={clearSendError}
                            onTyping={() => sendTyping(selectedConversation.id)}
                        />
                    </>
                ) : (
                    <View className="flex-1 items-center justify-center px-6">
                        <Text className="text-sm text-muted-foreground">Select a conversation to chat</Text>
                    </View>
                )}
            </View>

            {selectedConversation ? (
                <ConversationDetailsPanel
                    className="hidden w-[250px] my-4 mr-4 rounded-lg xl:flex"
                    conversation={selectedConversation}
                    participants={participants}
                    currentUserId={currentUser?.id ?? null}
                    loadingParticipants={participantsLoading}
                    participantsError={participantsError}
                    onShowUserInfo={openUserProfile}
                    onChangeParticipantRole={changeParticipantRole}
                    onRemoveParticipant={removeGroupParticipant}
                    onAddParticipants={() => setActiveModal('addParticipants')}
                    onLeaveGroup={leaveSelectedGroup}
                />
            ) : null}

            {mobileView === 'details' && selectedConversation ? (
                <ConversationDetailsPanel
                    className="absolute inset-0 z-40 h-full xl:hidden"
                    conversation={selectedConversation}
                    participants={participants}
                    currentUserId={currentUser?.id ?? null}
                    loadingParticipants={participantsLoading}
                    participantsError={participantsError}
                    onBack={() => setMobileView('chat')}
                    onShowUserInfo={openUserProfile}
                    onChangeParticipantRole={changeParticipantRole}
                    onRemoveParticipant={removeGroupParticipant}
                    onAddParticipants={() => setActiveModal('addParticipants')}
                    onLeaveGroup={leaveSelectedGroup}
                />
            ) : null}

            {activeModal ? (
                <PreviewDialog
                    activeModal={activeModal}
                    currentUserId={currentUser?.id ?? null}
                    profileUserId={profileUserId}
                    selectedConversation={selectedConversation}
                    participantNames={participantNames}
                    existingParticipantIds={participants.map((participant) => participant.userId)}
                    onConversationCreated={handleConversationCreated}
                    onAddParticipants={addGroupParticipants}
                    onSelectMessage={openMessageFromSummary}
                    onUnpinMessage={(messageId) => changeMessagePin(messageId, false)}
                    onClose={closeModal}
                />
            ) : null}
        </View>
    );
}
