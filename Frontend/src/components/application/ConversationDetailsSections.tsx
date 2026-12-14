import {
    ArrowLeft,
    Info,
    LogOut,
    Shield,
    ShieldCheck,
    Trash2,
    UserPlus,
} from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { Participant } from '@/api/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { getInitials } from '@/lib/initials';
import { PersonAvatar } from './PersonAvatar';

export function ConversationDetailsHeader({
    conversationName,
    isGroup,
    memberCount,
    loadingParticipants,
    participantsError,
    onBack,
}: {
    conversationName: string;
    isGroup: boolean;
    memberCount: number;
    loadingParticipants: boolean;
    participantsError: string | null;
    onBack?: () => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');

    return (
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
                    ? `Group chat${loadingParticipants || participantsError ? '' : ` · ${memberCount} members`}`
                    : 'Direct message'}
            </Text>
            <Badge variant="secondary" className="mt-2 rounded-full">
                <Text>{isGroup ? 'Group chat' : 'One-to-one chat'}</Text>
            </Badge>
        </View>
    );
}

export function ParticipantsSection({
    isGroup,
    participants,
    currentUserId,
    loadingParticipants,
    participantsError,
    canManageRoles,
    changingParticipantId,
    removingParticipantId,
    leavingGroup,
    roleChangeError,
    removeParticipantError,
    onShowUserInfo,
    onChangeParticipantRole,
    onRemoveParticipant,
}: {
    isGroup: boolean;
    participants: Participant[];
    currentUserId: string | null;
    loadingParticipants: boolean;
    participantsError: string | null;
    canManageRoles: boolean;
    changingParticipantId: string | null;
    removingParticipantId: string | null;
    leavingGroup: boolean;
    roleChangeError: string | null;
    removeParticipantError: string | null;
    onShowUserInfo: (userId: string) => void;
    onChangeParticipantRole: (participant: Participant) => void;
    onRemoveParticipant: (participant: Participant) => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const destructive = useCSSVariable('--color-destructive');
    const detailParticipants = isGroup
        ? participants
        : participants.filter((participant) => participant.userId !== currentUserId);

    return (
        <>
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
                            className="mx-4 flex-row items-center gap-3 rounded-lg px-1 py-3 xl:gap-1"
                        >
                            <PersonAvatar initials={getInitials(name)} sizeClassName="size-9" />
                            <View className="min-w-0 flex-1 gap-0.5 ml-1.5">
                                <Text className="text-xs font-medium" numberOfLines={2}>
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
                                className="size-8 xl:size-5"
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
                                        onPress={() => onChangeParticipantRole(participant)}
                                        className="size-8 xl:size-5"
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
                                            <Shield
                                                size={18}
                                                color={mutedForeground}
                                                className="text-muted-foreground"
                                            />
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
                                        onPress={() => onRemoveParticipant(participant)}
                                        className="size-8 xl:size-5"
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
                <Text className="px-5 pb-3 text-sm text-destructive">{removeParticipantError}</Text>
            ) : null}
        </>
    );
}

export function GroupActionsSection({
    loadingParticipants,
    participantsError,
    changingParticipantId,
    removingParticipantId,
    leavingGroup,
    leaveGroupError,
    onAddParticipants,
    onLeaveGroup,
}: {
    loadingParticipants: boolean;
    participantsError: string | null;
    changingParticipantId: string | null;
    removingParticipantId: string | null;
    leavingGroup: boolean;
    leaveGroupError: string | null;
    onAddParticipants: () => void;
    onLeaveGroup: () => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');

    return (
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
                    onPress={onLeaveGroup}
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
            </View>
        </>
    );
}
