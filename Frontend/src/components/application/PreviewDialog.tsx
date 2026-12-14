import { X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { Conversation } from '@/api/types';
import { CreateConversationContent } from '@/components/application/dialogs/CreateConversationContent';
// import { PinnedMessagesContent } from '@/components/application/dialogs/PinnedMessagesContent';
// import { SearchMessagesContent } from '@/components/application/dialogs/SearchMessagesContent';
import { UserProfileContent } from '@/components/application/dialogs/UserProfileContent';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

const modalTitles = {
    create: 'New conversation',
    search: 'Search messages',
    pinned: 'Pinned messages',
    profile: 'User information',
};

type ActiveModal = keyof typeof modalTitles | null;

export function PreviewDialog({
    activeModal,
    currentUserId,
    profileUserId,
    onConversationCreated,
    onClose,
}: {
    activeModal: ActiveModal;
    currentUserId: string | null;
    profileUserId: string | null;
    onConversationCreated: (conversation: Conversation) => void;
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
                {/* {activeModal === 'search' ? <SearchMessagesContent onClose={onClose} /> : null}
        {activeModal === 'pinned' ? <PinnedMessagesContent onClose={onClose} /> : null} */}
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
