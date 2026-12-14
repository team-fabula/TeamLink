import {
    ArrowLeft,
    Inbox,
    Info,
    LogOut,
    PenLine,
    Pin,
    Search,
    Settings2,
} from 'lucide-react-native';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { Conversation, Participant, ParticipantRole } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { getInitials } from '@/lib/initials';
import { logout } from '@/api/auth';
import { usePathname, useRouter } from 'expo-router';
import {
    ConversationDetailsHeader,
    GroupActionsSection,
    ParticipantsSection,
} from './ConversationDetailsSections';
import { PersonAvatar } from './PersonAvatar';

export { PersonAvatar };

function RailButton({
    label,
    selected = false,
    onPress,
    children,
}: {
    label: string;
    selected?: boolean;
    onPress?: () => void;
    children: ReactNode;
}) {
    return (
        <Button
            accessibilityLabel={label}
            variant={selected ? 'secondary' : 'ghost'}
            size="icon"
            className={selected ? 'bg-accent' : ''}
            onPress={onPress}
        >
            {children}
        </Button>
    );
}

function normalizeSearchText(value: string) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function ConversationList({
    conversations,
    selectedConversationId,
    loading,
    error,
    hasSearchQuery,
    onSelectConversation,
}: {
    conversations: Conversation[];
    selectedConversationId: string | null;
    loading: boolean;
    error: string | null;
    hasSearchQuery: boolean;
    onSelectConversation: (conversationId: string) => void;
}) {
    return (
        <ScrollView
            nativeID="preview-scroll-conversations"
            showsVerticalScrollIndicator={Platform.OS === 'web' ? undefined : false}
            showsHorizontalScrollIndicator={false}
            className="flex-1"
        >
            {loading ? (
                <View className="items-center gap-2 px-4 py-8">
                    <ActivityIndicator size="small" />
                    <Text className="text-sm text-muted-foreground">Loading conversations...</Text>
                </View>
            ) : error ? (
                <Text className="px-4 py-6 text-sm text-destructive">{error}</Text>
            ) : conversations.length === 0 ? (
                <View className="gap-1 px-4 py-6">
                    <Text className="text-sm font-semibold">
                        {hasSearchQuery ? 'No matching conversations' : 'No conversations yet'}
                    </Text>
                    <Text className="text-sm text-muted-foreground">
                        {hasSearchQuery
                            ? 'Try another name or message.'
                            : 'Your chats will show up here.'}
                    </Text>
                </View>
            ) : (
                conversations.map((conversation) => {
                    const title = conversation.name ?? 'Conversation';

                    return (
                        <Pressable
                            key={conversation.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Open ${title}`}
                            onPress={() => onSelectConversation(conversation.id)}
                            className={`flex-row items-center gap-3 border-b border-border/70 px-4 py-4 ${conversation.id === selectedConversationId ? 'bg-accent/80' : ''
                                }`}
                        >
                            <PersonAvatar initials={getInitials(title)} />
                            <View className="min-w-0 flex-1 gap-1">
                                <Text className="flex-1 text-sm font-semibold" numberOfLines={1}>
                                    {title}
                                </Text>
                                <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
                                    {conversation.lastMessage?.content ?? 'No messages yet'}
                                </Text>
                            </View>
                            {conversation.unreadCount > 0 ? (
                                <View className="size-5 items-center justify-center rounded-full bg-primary">
                                    <Text className="text-[10px] font-semibold text-primary-foreground">
                                        {conversation.unreadCount}
                                    </Text>
                                </View>
                            ) : null}
                        </Pressable>
                    );
                })
            )}
        </ScrollView>
    );
}

export function ConversationSidebar({
    className,
    conversations,
    selectedConversationId,
    loading,
    error,
    onCreateConversation,
    onSelectConversation,
}: {
    className: string;
    conversations: Conversation[];
    selectedConversationId: string | null;
    loading: boolean;
    error: string | null;
    onCreateConversation: () => void;
    onSelectConversation: (conversationId: string) => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const primaryForeground = useCSSVariable('--color-primary-foreground');
    const [searchQuery, setSearchQuery] = useState('');
    const normalizedQuery = normalizeSearchText(searchQuery.trim());
    const filteredConversations = normalizedQuery
        ? conversations.filter((conversation) =>
              normalizeSearchText(
                  `${conversation.name ?? ''} ${conversation.lastMessage?.content ?? ''}`,
              ).includes(normalizedQuery),
          )
        : conversations;

    return (
        <View className={`flex-col bg-card ${className}`}>
            <View className="gap-4 px-5 pb-4 pt-6">
                <View className="flex-row items-center justify-between">
                    <Text className="text-xl font-bold tracking-tight">Messages</Text>
                    <Button
                        variant="ghost"
                        size="icon"
                        accessibilityLabel="Create conversation"
                        onPress={onCreateConversation}
                        className="size-10 bg-primary"
                    >
                        <PenLine size={17} color={primaryForeground} className="text-primary-foreground" />
                    </Button>
                </View>
                <View className="flex-row items-center">
                    <Search size={16} color={mutedForeground} className="text-muted-foreground" />
                    <Input
                        accessibilityLabel="Search conversations"
                        placeholder="Search conversations"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        returnKeyType="search"
                        className="ml-2 h-10 flex-1"
                    />
                </View>
            </View>
            <ConversationList
                conversations={filteredConversations}
                selectedConversationId={selectedConversationId}
                loading={loading}
                error={error}
                hasSearchQuery={normalizedQuery.length > 0}
                onSelectConversation={onSelectConversation}
            />
        </View>
    );
}

export function NavigationRail({ className, initials }: { className: string; initials: string }) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const primary = useCSSVariable('--color-primary');

    const router = useRouter();
    const pathname = usePathname();
    const isProfileRoute = pathname === '/profile' || pathname === '/settings';

    async function signOut() {
        try {
            await logout();
        } catch (cause) {
            console.error('Could not complete server-side sign out.', cause);
        } finally {
            router.replace('/login');
        }
    }

    return (
        <View className={`flex-col items-center py-5 ${className}`}>
            <View className="gap-3">
                <RailButton
                    label="Inbox"
                    selected={pathname === '/messaging'}
                    onPress={() => router.navigate('/messaging')}
                >
                    <Inbox size={19} color={primary} className="text-primary" />
                </RailButton>
            </View>
            <View className="mt-auto gap-3">
                <RailButton label="Logout" onPress={() => void signOut()}>
                    <LogOut size={19} color={mutedForeground} className="text-muted-foreground" />
                </RailButton>
                <RailButton
                    label="Settings"
                    selected={isProfileRoute}
                    onPress={() => router.navigate('/profile')}
                >
                    <Settings2 size={19} color={mutedForeground} className="text-muted-foreground" />
                </RailButton>
                <PersonAvatar initials={initials} />
            </View>
        </View>
    );
}

export function ConversationDetailsPanel({
    className,
    conversation,
    participants,
    currentUserId,
    loadingParticipants,
    participantsError,
    onBack,
    onShowUserInfo,
    onChangeParticipantRole,
    onRemoveParticipant,
    onAddParticipants,
    onLeaveGroup,
}: {
    className: string;
    conversation: Conversation;
    participants: Participant[];
    currentUserId: string | null;
    loadingParticipants: boolean;
    participantsError: string | null;
    onBack?: () => void;
    onShowUserInfo: (userId: string) => void;
    onChangeParticipantRole: (participantId: string, role: ParticipantRole) => Promise<void>;
    onRemoveParticipant: (participantId: string) => Promise<void>;
    onAddParticipants: () => void;
    onLeaveGroup: () => Promise<void>;
}) {
    const isGroup = conversation.type === 'GROUP';
    const canManageRoles = isGroup && conversation.role === 'ADMIN';
    const conversationName = conversation.name ?? 'Conversation';
    const [changingParticipantId, setChangingParticipantId] = useState<string | null>(null);
    const [roleChangeError, setRoleChangeError] = useState<string | null>(null);
    const [removingParticipantId, setRemovingParticipantId] = useState<string | null>(null);
    const [removeParticipantError, setRemoveParticipantError] = useState<string | null>(null);
    const [leavingGroup, setLeavingGroup] = useState(false);
    const [leaveGroupError, setLeaveGroupError] = useState<string | null>(null);
    async function changeParticipantRole(participant: Participant) {
        if (changingParticipantId || removingParticipantId) return;

        setChangingParticipantId(participant.userId);
        setRoleChangeError(null);
        try {
            await onChangeParticipantRole(
                participant.userId,
                participant.role === 'ADMIN' ? 'MEMBER' : 'ADMIN',
            );
        } catch (cause) {
            setRoleChangeError(
                cause instanceof Error ? cause.message : 'Could not change the participant role.',
            );
        } finally {
            setChangingParticipantId(null);
        }
    }

    async function removeGroupParticipant(participant: Participant) {
        if (changingParticipantId || removingParticipantId) return;

        setRemovingParticipantId(participant.userId);
        setRemoveParticipantError(null);
        try {
            await onRemoveParticipant(participant.userId);
        } catch (cause) {
            setRemoveParticipantError(
                cause instanceof Error ? cause.message : 'Could not remove the participant.',
            );
        } finally {
            setRemovingParticipantId(null);
        }
    }

    async function leaveGroup() {
        if (leavingGroup) return;

        setLeavingGroup(true);
        setLeaveGroupError(null);
        try {
            await onLeaveGroup();
        } catch (cause) {
            setLeaveGroupError(cause instanceof Error ? cause.message : 'Could not leave the group.');
            setLeavingGroup(false);
        }
    }

    return (
        <View className={`flex-col bg-card ${className}`}>
            <ScrollView
                nativeID="preview-scroll-details"
                showsVerticalScrollIndicator={Platform.OS === 'web' ? undefined : false}
                showsHorizontalScrollIndicator={false}
                className="flex-1"
            >
                <ConversationDetailsHeader
                    conversationName={conversationName}
                    isGroup={isGroup}
                    memberCount={participants.length}
                    loadingParticipants={loadingParticipants}
                    participantsError={participantsError}
                    onBack={onBack}
                />
                <ParticipantsSection
                    isGroup={isGroup}
                    participants={participants}
                    currentUserId={currentUserId}
                    loadingParticipants={loadingParticipants}
                    participantsError={participantsError}
                    canManageRoles={canManageRoles}
                    changingParticipantId={changingParticipantId}
                    removingParticipantId={removingParticipantId}
                    leavingGroup={leavingGroup}
                    roleChangeError={roleChangeError}
                    removeParticipantError={removeParticipantError}
                    onShowUserInfo={onShowUserInfo}
                    onChangeParticipantRole={(participant) => void changeParticipantRole(participant)}
                    onRemoveParticipant={(participant) => void removeGroupParticipant(participant)}
                />
                {isGroup ? (
                    <GroupActionsSection
                        loadingParticipants={loadingParticipants}
                        participantsError={participantsError}
                        changingParticipantId={changingParticipantId}
                        removingParticipantId={removingParticipantId}
                        leavingGroup={leavingGroup}
                        leaveGroupError={leaveGroupError}
                        onAddParticipants={onAddParticipants}
                        onLeaveGroup={() => void leaveGroup()}
                    />
                ) : null}
            </ScrollView>
        </View>
    );
}

export function ConversationHeader({
    conversation,
    pinnedCount = 0,
    pinnedCountError = null,
    onBack,
    onSearch,
    onShowPinned,
    onShowDetails,
}: {
    conversation: Conversation;
    pinnedCount?: number;
    pinnedCountError?: string | null;
    onBack: () => void;
    onSearch: () => void;
    onShowPinned: () => void;
    onShowDetails: () => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const title = conversation.name ?? 'Conversation';

    return (
        <View className="flex-row items-center justify-between rounded-lg bg-card mt-4 mx-4 px-2 py-3 sm:px-4 md:px-6 md:py-4">
            <View className="min-w-0 flex-1 flex-row items-center gap-3">
                <Button
                    variant="ghost"
                    size="icon"
                    accessibilityLabel="Back to conversations"
                    onPress={onBack}
                    className="size-8 mr-2 md:hidden"
                >
                    <ArrowLeft size={24} color={mutedForeground} className="text-muted-foreground" />
                </Button>
                <PersonAvatar initials={getInitials(title)} sizeClassName="size-8 md:size-10" />
                <View className="min-w-0 flex-1 gap-1">
                    <Text className="font-semibold" numberOfLines={1}>
                        {title}
                    </Text>
                    <Text className="hidden text-xs text-muted-foreground sm:flex">
                        {conversation.type === 'GROUP' ? 'Group conversation' : 'Direct message'}
                    </Text>
                </View>
            </View>
            <View className="flex-row items-center gap-1 sm:gap-0">
                <Button
                    variant="ghost"
                    size="icon"
                    accessibilityLabel="Search messages"
                    onPress={onSearch}
                    className="size-8"
                >
                    <Search size={20} color={mutedForeground} className="text-muted-foreground" />
                </Button>
                <View className="relative">
                    <Button
                        variant="ghost"
                        size="icon"
                        accessibilityLabel="Pinned messages"
                        onPress={onShowPinned}
                        className="size-8"
                    >
                        <Pin size={20} color={mutedForeground} className="text-muted-foreground" />
                    </Button>
                    {pinnedCountError ? (
                        <View className="absolute -right-1 -top-1 min-w-4 items-center rounded-full bg-destructive px-1">
                            <Text
                                accessibilityLabel="Pinned message count unavailable"
                                className="text-[9px] font-semibold text-white"
                            >
                                !
                            </Text>
                        </View>
                    ) : pinnedCount > 0 ? (
                        <View className="absolute -right-1 -top-1 min-w-4 items-center rounded-full bg-primary px-1">
                            <Text className="text-[9px] font-semibold text-primary-foreground">
                                {pinnedCount}
                            </Text>
                        </View>
                    ) : null}
                </View>
                <Button
                    variant="ghost"
                    size="icon"
                    accessibilityLabel="Conversation details"
                    onPress={onShowDetails}
                    className="size-8 xl:hidden"
                >
                    <Info size={20} color={mutedForeground} className="text-muted-foreground" />
                </Button>
            </View>
        </View>
    );
}
