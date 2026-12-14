import {
    ArrowLeft,
    Inbox,
    Info,
    LogOut,
    PenLine,
    Pin,
    Search,
    Shield,
    ShieldCheck,
    Settings2,
    Trash2,
    UserPlus,
} from 'lucide-react-native';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { Conversation, Participant, ParticipantRole } from '@/api/types';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { getInitials } from '@/lib/initials';
import { getAvatarColors } from '@/lib/avatar-colors';
import { logout } from '@/api/auth';
import { useRouter } from 'expo-router';

// import { Trash2, UserPlus } from 'lucide-react-native';

export function PersonAvatar({
    initials,
    className = '',
    sizeClassName = 'size-10',
}: {
    initials: string;
    className?: string;
    sizeClassName?: string;
}) {
    const avatarColors = getAvatarColors(initials);

    return (
        <Avatar alt={`Avatar for ${initials}`} className={sizeClassName}>
            <AvatarFallback className={avatarColors.background + ' ' + className}>
                <Text className={`text-xs font-semibold ${avatarColors.foreground}`}>{initials}</Text>
            </AvatarFallback>
        </Avatar>
    );
}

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

function ConversationList({
    conversations,
    selectedConversationId,
    loading,
    error,
    onSelectConversation,
}: {
    conversations: Conversation[];
    selectedConversationId: string | null;
    loading: boolean;
    error: string | null;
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
                    <Text className="text-sm font-semibold">No conversations yet</Text>
                    <Text className="text-sm text-muted-foreground">Your chats will show up here.</Text>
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
                        editable={true}
                        className="ml-2 h-10 flex-1"
                    />
                </View>
            </View>
            <ConversationList
                conversations={conversations}
                selectedConversationId={selectedConversationId}
                loading={loading}
                error={error}
                onSelectConversation={onSelectConversation}
            />
        </View>
    );
}

export function NavigationRail({ className, initials }: { className: string; initials: string }) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const primary = useCSSVariable('--color-primary');

    const router = useRouter();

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
                <RailButton label="Inbox" selected>
                    <Inbox size={19} color={primary} className="text-primary" />
                </RailButton>
            </View>
            <View className="mt-auto gap-3">
                <RailButton label="Logout" onPress={() => void signOut()}>
                    <LogOut size={19} color={mutedForeground} className="text-muted-foreground" />
                </RailButton>
                <RailButton label="Settings">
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
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const destructive = useCSSVariable('--color-destructive');
    const isGroup = conversation.type === 'GROUP';
    const canManageRoles = isGroup && conversation.role === 'ADMIN';
    const conversationName = conversation.name ?? 'Conversation';
    const [changingParticipantId, setChangingParticipantId] = useState<string | null>(null);
    const [roleChangeError, setRoleChangeError] = useState<string | null>(null);
    const [removingParticipantId, setRemovingParticipantId] = useState<string | null>(null);
    const [removeParticipantError, setRemoveParticipantError] = useState<string | null>(null);
    const [leavingGroup, setLeavingGroup] = useState(false);
    const [leaveGroupError, setLeaveGroupError] = useState<string | null>(null);
    const detailParticipants = isGroup
        ? participants
        : participants.filter((participant) => participant.userId !== currentUserId);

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
                <View className="relative items-center gap-2 px-5 py-7">
                    <PersonAvatar initials={getInitials(conversationName)} sizeClassName="size-16" />
                    {onBack ? (
                        <Button
                            variant="ghost"
                            size="icon"
                            accessibilityLabel="Back to conversation"
                            onPress={onBack}
                            className="absolute left-5 top-7 z-10 size-8"
                        >
                            <ArrowLeft size={24} color={mutedForeground} className="text-muted-foreground" />
                        </Button>
                    ) : null}
                    <Text className="mt-1 text-base font-semibold">{conversationName}</Text>
                    <Text className="text-xs text-muted-foreground">
                        {isGroup
                            ? `Group chat${loadingParticipants || participantsError ? '' : ` · ${detailParticipants.length} members`}`
                            : 'Direct message'}
                    </Text>
                    <Badge variant="secondary" className="mt-2 rounded-full">
                        <Text>{isGroup ? 'Group chat' : 'One-to-one chat'}</Text>
                    </Badge>
                </View>
                <View className="mx-5 h-px bg-border" />
                <View className="flex-row items-center justify-between px-5 pb-2 pt-5">
                    <Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {isGroup ? 'Participants' : 'Contact'}
                    </Text>
                    {!loadingParticipants && !participantsError ? (
                        <Text className="text-xs text-muted-foreground">{detailParticipants.length}</Text>
                    ) : null}
                </View>
                {loadingParticipants ? (
                    <Text className="px-5 py-3 text-sm text-muted-foreground">Loading participants...</Text>
                ) : participantsError ? (
                    <Text className="px-5 py-3 text-sm text-destructive">{participantsError}</Text>
                ) : detailParticipants.length > 0 ? (
                    detailParticipants.map((participant) => {
                        const isCurrentUser = participant.userId === currentUserId;
                        const name = `${participant.firstName} ${participant.lastName}`.trim();
                        const role = isGroup ? (participant.role === 'ADMIN' ? 'Admin' : 'Member') : 'Contact';

                        return (
                            <View
                                key={participant.userId}
                                className="mx-4 flex-row items-center gap-3 rounded-lg px-1 py-3"
                            >
                                <PersonAvatar initials={getInitials(name)} sizeClassName="size-9" />
                                <View className="min-w-0 flex-1 gap-0.5">
                                    <Text className="text-xs font-medium" numberOfLines={1}>
                                        {isCurrentUser ? 'You' : name}
                                    </Text>
                                    <Text className="text-[11px] text-muted-foreground" numberOfLines={1}>
                                        {role}
                                    </Text>
                                </View>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    accessibilityLabel={`View ${name}'s information`}
                                    onPress={() => onShowUserInfo(participant.userId)}
                                    className="size-8"
                                >
                                    <Info size={20} color={mutedForeground} className="text-muted-foreground" />
                                </Button>
                                {canManageRoles && !isCurrentUser ? (
                                    <>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            accessibilityLabel={
                                                participant.role === 'ADMIN'
                                                    ? `Remove admin role from ${name}`
                                                    : `Make ${name} an admin`
                                            }
                                            disabled={
                                                changingParticipantId !== null ||
                                                removingParticipantId !== null ||
                                                leavingGroup
                                            }
                                            onPress={() => void changeParticipantRole(participant)}
                                            className="size-8"
                                        >
                                            {changingParticipantId === participant.userId ? (
                                                <ActivityIndicator size="small" color={mutedForeground} />
                                            ) : participant.role === 'ADMIN' ? (
                                                <ShieldCheck
                                                    size={18}
                                                    color={mutedForeground}
                                                    className="text-muted-foreground"
                                                />
                                            ) : (
                                                <Shield size={18} color={mutedForeground} className="text-muted-foreground" />
                                            )}
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            accessibilityLabel={`Remove ${name} from group`}
                                            disabled={
                                                changingParticipantId !== null ||
                                                removingParticipantId !== null ||
                                                leavingGroup
                                            }
                                            onPress={() => void removeGroupParticipant(participant)}
                                            className="size-8"
                                        >
                                            {removingParticipantId === participant.userId ? (
                                                <ActivityIndicator size="small" color={destructive} />
                                            ) : (
                                                <Trash2
                                                    size={18}
                                                    color={destructive}
                                                    className="text-destructive"
                                                />
                                            )}
                                        </Button>
                                    </>
                                ) : null}
                            </View>
                        );
                    })
                ) : (
                    <Text className="px-5 py-3 text-sm text-muted-foreground">
                        {isGroup ? 'No participants found.' : 'Contact information unavailable.'}
                    </Text>
                )}
                {roleChangeError ? (
                    <Text className="px-5 pb-3 text-sm text-destructive">{roleChangeError}</Text>
                ) : null}
                {removeParticipantError ? (
                    <Text className="px-5 pb-3 text-sm text-destructive">
                        {removeParticipantError}
                    </Text>
                ) : null}

                {isGroup ? (
                    <>
                        <View className="mx-1 my-3 h-px bg-border" />
                        <View className="mx-4 gap-2 pb-4">
                            <Button
                                variant="outline"
                                className="w-full flex-row justify-start gap-2"
                                accessibilityLabel="Add participants"
                                disabled={loadingParticipants || participantsError !== null}
                                onPress={onAddParticipants}
                            >
                                <UserPlus size={16} color={mutedForeground} className="text-muted-foreground" />
                                <Text>Add participants</Text>
                            </Button>
                            <Button
                                variant="outline"
                                className="w-full flex-row justify-start gap-2"
                                accessibilityLabel="Leave group"
                                disabled={
                                    leavingGroup ||
                                    changingParticipantId !== null ||
                                    removingParticipantId !== null
                                }
                                onPress={() => void leaveGroup()}
                            >
                                {leavingGroup ? (
                                    <ActivityIndicator size="small" color={mutedForeground} />
                                ) : (
                                    <LogOut size={16} color={mutedForeground} className="text-muted-foreground" />
                                )}
                                <Text>{leavingGroup ? 'Leaving group...' : 'Leave group'}</Text>
                            </Button>
                            {leaveGroupError ? (
                                <Text className="text-sm text-destructive">{leaveGroupError}</Text>
                            ) : null}
                            {/* {conversation.role === 'ADMIN' ? (
                                                                <>
                                                                        <Button
                                                                                variant="outline"
                                                                                className="w-full flex-row justify-start gap-2"
                                                                                accessibilityLabel="Edit group details"
                                                                        >
                                                                                <PenLine size={16} color={mutedForeground} className="text-muted-foreground" />
                                                                                <Text>Edit group details</Text>
                                                                        </Button>
                                                                        <Button
                                                                                variant="outline"
                                                                                className="w-full flex-row justify-start gap-2"
                                                                                accessibilityLabel="Delete group"
                                                                        >
                                                                                <Trash2 size={16} className="text-destructive" />
                                                                                <Text className="text-destructive">Delete group</Text>
                                                                        </Button>
                                                                </>
                                                        ) : null} */}
                        </View>
                    </>
                ) : null}
            </ScrollView>
        </View>
    );
}

export function ConversationHeader({
    conversation,
    pinnedCount = 0,
    onBack,
    onSearch,
    onShowPinned,
    onShowDetails,
}: {
    conversation: Conversation;
    pinnedCount?: number;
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
                    {pinnedCount > 0 ? (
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
