import { X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { Conversation } from '@/api/types';
import { AddParticipantsContent } from '@/components/application/dialogs/AddParticipantsContent';
import { CreateConversationContent } from '@/components/application/dialogs/CreateConversationContent';
import { PinnedMessagesContent } from '@/components/application/dialogs/PinnedMessagesContent';
import { SearchMessagesContent } from '@/components/application/dialogs/SearchMessagesContent';
import { UserProfileContent } from '@/components/application/dialogs/UserProfileContent';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

const modalTitles = {
    create: 'New conversation',
    addParticipants: 'Add participants',
    search: 'Search messages',
    pinned: 'Pinned messages',
    profile: 'User information',
};

type ActiveModal = keyof typeof modalTitles | null;

export function PreviewDialog({
    activeModal,
    currentUserId,
    profileUserId,
    selectedConversation,
    participantNames,
    existingParticipantIds,
    onConversationCreated,
    onAddParticipants,
    onSelectMessage,
    onUnpinMessage,
    onClose,
}: {
    activeModal: ActiveModal;
    currentUserId: string | null;
    profileUserId: string | null;
    selectedConversation: Conversation | null;
    participantNames: Record<string, string>;
    existingParticipantIds: string[];
    onConversationCreated: (conversation: Conversation) => void;
    onAddParticipants: (participantIds: string[]) => Promise<void>;
    onSelectMessage: (messageId: string) => void;
    onUnpinMessage: (messageId: string) => Promise<void>;
    onClose: () => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');

    if (!activeModal) return null;

    return (
        <View className="absolute inset-0 z-50 items-center justify-center px-4">
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close dialog"
                onPress={onClose}
                className="absolute inset-0 bg-black/50"
            />
            <View className="w-full max-w-[460px] rounded-2xl border border-border bg-background p-5 shadow-xl">
                <View className="mb-5 flex-row items-center justify-between">
                    <Text className="text-lg font-semibold">{modalTitles[activeModal]}</Text>
                    <Button
                        variant="ghost"
                        size="icon"
                        accessibilityLabel="Close dialog"
                        onPress={onClose}
                    >
                        <X size={18} color={mutedForeground} className="text-muted-foreground" />
                    </Button>
                </View>

                {activeModal === 'create' ? (
                    <CreateConversationContent
                        currentUserId={currentUserId}
                        onClose={onClose}
                        onCreated={onConversationCreated}
                    />
                ) : null}
                {activeModal === 'addParticipants' && selectedConversation?.type === 'GROUP' ? (
                    <AddParticipantsContent
                        key={selectedConversation.id}
                        existingParticipantIds={existingParticipantIds}
                        onClose={onClose}
                        onAddParticipants={onAddParticipants}
                    />
                ) : null}
                {activeModal === 'search' ? (
                    selectedConversation ? (
                        <SearchMessagesContent
                            key={selectedConversation.id}
                            conversationId={selectedConversation.id}
                            currentUserId={currentUserId}
                            participantNames={participantNames}
                            onSelectMessage={onSelectMessage}
                        />
                    ) : (
                        <Text className="py-4 text-sm text-muted-foreground">
                            The conversation is no longer available.
                        </Text>
                    )
                ) : null}
                {activeModal === 'pinned' ? (
                    selectedConversation ? (
                        <PinnedMessagesContent
                            key={selectedConversation.id}
                            conversationId={selectedConversation.id}
                            currentUserId={currentUserId}
                            participantNames={participantNames}
                            onSelectMessage={onSelectMessage}
                            onUnpinMessage={onUnpinMessage}
                        />
                    ) : (
                        <Text className="py-4 text-sm text-muted-foreground">
                            The conversation is no longer available.
                        </Text>
                    )
                ) : null}
                {activeModal === 'profile' ? (
                    profileUserId ? (
                        <UserProfileContent key={profileUserId} userId={profileUserId} />
                    ) : (
                        <Text className="text-sm text-muted-foreground">
                            User information is unavailable.
                        </Text>
                    )
                ) : null}
            </View>
        </View>
    );
}
