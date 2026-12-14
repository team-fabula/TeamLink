import { Ellipsis, Pencil, Pin, Smile, Trash2 } from 'lucide-react-native';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import {
    Animated,
    Modal,
    PanResponder,
    Platform,
    Pressable,
    useWindowDimensions,
    View,
} from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { Message, ReactionType } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

export type MessagePopoverType = 'reaction' | 'actions';

type ReactionOption = {
    type: ReactionType;
    emoji: string;
    label: string;
};

export const REACTION_OPTIONS: ReactionOption[] = [
    { type: 'LIKE', emoji: '❤️', label: 'Like' },
    { type: 'LOVE', emoji: '😍', label: 'Love' },
    { type: 'LAUGH', emoji: '😂', label: 'Laugh' },
    { type: 'SAD', emoji: '😢', label: 'Sad' },
    { type: 'THUMBS_UP', emoji: '👍', label: 'Thumbs up' },
];

function ReactionPicker({
    selectedReaction,
    onSelectReaction,
    disabled,
    compact = false,
}: {
    selectedReaction: ReactionType | null;
    onSelectReaction: (reactionType: ReactionType) => void;
    disabled: boolean;
    compact?: boolean;
}) {
    return (
        <View className={compact ? 'flex-row justify-evenly rounded-xl border border-border bg-muted/20 p-2' : 'flex-row items-center gap-0.5'}>
            {REACTION_OPTIONS.map(({ type, emoji, label }) => {
                const selected = selectedReaction === type;

                return (
                    <Button
                        key={type}
                        accessibilityLabel={selected ? `Remove ${label} reaction` : `React with ${label}`}
                        accessibilityState={{ selected }}
                        disabled={disabled}
                        onPress={() => onSelectReaction(type)}
                        variant="ghost"
                        size="icon"
                        className={`${compact ? 'size-10' : 'size-8'} rounded-full ${selected ? 'bg-accent' : ''} ${disabled ? 'opacity-50' : ''}`}
                    >
                        <Text className={compact ? 'text-lg' : 'text-base'}>{emoji}</Text>
                    </Button>
                );
            })}
        </View>
    );
}

export function MessageActionControls({
    message,
    author,
    isOwnMessage,
    openPopover,
    selectedReaction,
    canReact,
    onChangeReaction,
    canPin,
    onSetPinned,
    canDelete,
    onDelete,
    canEdit,
    onEdit,
    onTogglePopover,
    onClosePopover,
}: {
    message: Message;
    author: string;
    isOwnMessage: boolean;
    openPopover: MessagePopoverType | null;
    selectedReaction: ReactionType | null;
    canReact: boolean;
    onChangeReaction: (reactionType: ReactionType | null) => Promise<void>;
    canPin: boolean;
    onSetPinned: (isPinned: boolean) => Promise<void>;
    canDelete: boolean;
    onDelete: () => Promise<void>;
    canEdit: boolean;
    onEdit: () => void;
    onTogglePopover: (type: MessagePopoverType) => void;
    onClosePopover: () => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const destructive = useCSSVariable('--color-destructive');
    const isReactionOpen = openPopover === 'reaction';
    const isActionsOpen = openPopover === 'actions';
    const [isSavingReaction, setIsSavingReaction] = useState(false);
    const [reactionError, setReactionError] = useState<string | null>(null);
    const [isChangingPin, setIsChangingPin] = useState(false);
    const [pinError, setPinError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const isActionPending = isSavingReaction || isChangingPin || isDeleting;

    async function handleReactionSelection(reactionType: ReactionType) {
        if (isActionPending || !canReact) return;

        setReactionError(null);
        setIsSavingReaction(true);
        try {
            await onChangeReaction(
                selectedReaction === reactionType ? null : reactionType,
            );
            onClosePopover();
        } catch (cause) {
            setReactionError(
                cause instanceof Error ? cause.message : 'Could not update the reaction.',
            );
        } finally {
            setIsSavingReaction(false);
        }
    }

    async function handlePinToggle() {
        if (isActionPending || !canPin) return;

        setPinError(null);
        setIsChangingPin(true);
        try {
            await onSetPinned(!message.isPinned);
            onClosePopover();
        } catch (cause) {
            setPinError(cause instanceof Error ? cause.message : 'Could not update the pin.');
        } finally {
            setIsChangingPin(false);
        }
    }

    async function handleDelete() {
        if (isActionPending || !canDelete) return;

        setDeleteError(null);
        setIsDeleting(true);
        try {
            await onDelete();
            onClosePopover();
        } catch (cause) {
            setDeleteError(
                cause instanceof Error ? cause.message : 'Could not delete the message.',
            );
        } finally {
            setIsDeleting(false);
        }
    }

    function handleEdit() {
        if (isActionPending || !canEdit) return;

        onClosePopover();
        onEdit();
    }

    const longMessage = (message.content?.length ?? 100) > 7;

    return (
        <View className="flex-row items-center gap-0.5">
            <View className="relative">
                <Button
                    accessibilityLabel="Add reaction"
                    accessibilityState={{ expanded: isReactionOpen }}
                    onPress={() => onTogglePopover('reaction')}
                    variant="ghost"
                    size="icon"
                    className="size-7 rounded-full"
                >
                    <Smile size={15} color={mutedForeground} className="text-muted-foreground" />
                </Button>
                {isReactionOpen ? (
                    <View
                        nativeID="message-popover"
                        className={`absolute bottom-full z-50 -mb-1 rounded-full border border-border bg-card p-1 shadow-lg ${(isOwnMessage && longMessage) || (!isOwnMessage && !longMessage) ? '-left-5' : '-right-5'}`}
                    >
                        <ReactionPicker
                            selectedReaction={selectedReaction}
                            onSelectReaction={(reactionType) =>
                                void handleReactionSelection(reactionType)
                            }
                            disabled={isActionPending || !canReact}
                        />
                        {reactionError ? (
                            <Text className="px-2 pb-1 text-xs text-destructive">
                                {reactionError}
                            </Text>
                        ) : null}
                    </View>
                ) : null}
            </View>

            <View className="relative">
                <Button
                    accessibilityLabel={
                        isOwnMessage
                            ? 'More actions for your message'
                            : `More actions for ${author}'s message`
                    }
                    accessibilityState={{ expanded: isActionsOpen }}
                    onPress={() => onTogglePopover('actions')}
                    variant="ghost"
                    size="icon"
                    className="size-7 rounded-full"
                >
                    <Ellipsis size={16} color={mutedForeground} className="text-muted-foreground" />
                </Button>
                {isActionsOpen ? (
                    <View
                        nativeID="message-popover"
                        className={`absolute bottom-full z-50 -mb-1 w-40 max-w-[calc(100vw-32px)] rounded-xl border border-border bg-card p-1 shadow-lg ${(isOwnMessage && longMessage) || (!isOwnMessage && !longMessage) ? '-left-5' : '-right-5'
                            }`}
                    >
                        {canEdit ? (
                            <Button
                                variant="ghost"
                                disabled={isActionPending}
                                onPress={handleEdit}
                                className="h-9 w-full flex-row justify-start gap-2 rounded-lg px-3"
                            >
                                <Pencil size={15} color={mutedForeground} className="text-muted-foreground" />
                                <Text>Edit</Text>
                            </Button>
                        ) : null}
                        <Button
                            variant="ghost"
                            disabled={isActionPending || !canPin}
                            onPress={() => void handlePinToggle()}
                            className="h-9 w-full flex-row justify-start gap-2 rounded-lg px-3"
                        >
                            <Pin size={15} color={mutedForeground} className="text-muted-foreground" />
                            <Text>{isChangingPin ? 'Updating...' : message.isPinned ? 'Unpin' : 'Pin'}</Text>
                        </Button>
                        {pinError ? (
                            <Text className="px-3 py-1 text-xs text-destructive">{pinError}</Text>
                        ) : null}
                        {isOwnMessage ? (
                            <Button
                                variant="ghost"
                                disabled={isActionPending || !canDelete}
                                onPress={() => void handleDelete()}
                                className="h-9 w-full flex-row justify-start gap-2 rounded-lg px-3"
                            >
                                <Trash2 size={15} color={destructive} className="text-destructive" />
                                <Text className="text-destructive">
                                    {isDeleting ? 'Deleting...' : 'Delete'}
                                </Text>
                            </Button>
                        ) : null}
                        {deleteError ? (
                            <Text className="px-3 py-1 text-xs text-destructive">{deleteError}</Text>
                        ) : null}
                    </View>
                ) : null}
            </View>
        </View>
    );
}

export type MessageActionSheetMessage = {
    id: string;
    author: string;
    time: string;
    own: boolean;
    isDeleted: boolean;
    isPinned: boolean;
    canEdit: boolean;
};

export function MessageActionSheet({
    message,
    selectedReaction,
    canReact,
    onSelectReaction,
    canPin,
    onSetPinned,
    canDelete,
    onDelete,
    onEdit,
    onClose,
}: {
    message: MessageActionSheetMessage | null;
    selectedReaction: ReactionType | null;
    canReact: boolean;
    onSelectReaction: (reactionType: ReactionType | null) => Promise<void>;
    canPin: boolean;
    onSetPinned: (isPinned: boolean) => Promise<void>;
    canDelete: boolean;
    onDelete: () => Promise<void>;
    onEdit: () => void;
    onClose: () => void;
}) {
    const { height } = useWindowDimensions();
    const useNativeDriver = Platform.OS !== 'web';
    const [translateY] = useState(() => new Animated.Value(0));
    const [backdropOpacity] = useState(() => new Animated.Value(0));
    const [isSelectingReaction, setIsSelectingReaction] = useState(false);
    const [reactionError, setReactionError] = useState<string | null>(null);
    const [isChangingPin, setIsChangingPin] = useState(false);
    const [pinError, setPinError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const isActionPending = isSelectingReaction || isChangingPin || isDeleting;
    const messageId = message?.id;
    const [dismissingMessageId, setDismissingMessageId] = useState<string | null>(null);
    const isDismissing = messageId !== undefined && messageId === dismissingMessageId;

    const dismiss = useCallback((afterDismiss?: () => void) => {
        if (isDismissing || !messageId) return;

        setDismissingMessageId(messageId);
        Animated.parallel([
            Animated.timing(translateY, {
                toValue: height,
                duration: 220,
                useNativeDriver,
            }),
            Animated.timing(backdropOpacity, {
                toValue: 0,
                duration: 180,
                useNativeDriver,
            }),
        ]).start(({ finished }) => {
            setDismissingMessageId(null);
            if (finished) {
                onClose();
                afterDismiss?.();
            }
        });
    }, [
        backdropOpacity,
        height,
        isDismissing,
        messageId,
        onClose,
        translateY,
        useNativeDriver,
    ]);

    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onStartShouldSetPanResponder: () => !isDismissing,
                onMoveShouldSetPanResponder: (_, gestureState) =>
                    !isDismissing &&
                    gestureState.dy > 6 &&
                    Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
                onPanResponderMove: (_, gestureState) => {
                    if (gestureState.dy > 0) translateY.setValue(gestureState.dy);
                },
                onPanResponderRelease: (_, gestureState) => {
                    if (gestureState.dy > 90 || (gestureState.dy > 24 && gestureState.vy > 0.7)) {
                        dismiss();
                        return;
                    }

                    Animated.spring(translateY, {
                        toValue: 0,
                        useNativeDriver,
                        tension: 180,
                        friction: 24,
                    }).start();
                },
                onPanResponderTerminate: () => {
                    if (isDismissing) return;

                    Animated.spring(translateY, {
                        toValue: 0,
                        useNativeDriver,
                        tension: 180,
                        friction: 24,
                    }).start();
                },
            }),
        [dismiss, isDismissing, translateY, useNativeDriver],
    );

    useLayoutEffect(() => {
        if (!messageId) return;

        translateY.setValue(height);
        backdropOpacity.setValue(0);

        const openingAnimation = Animated.parallel([
            Animated.spring(translateY, {
                toValue: 0,
                useNativeDriver,
                tension: 70,
                friction: 14,
            }),
            Animated.timing(backdropOpacity, {
                toValue: 1,
                duration: 180,
                useNativeDriver,
            }),
        ]);
        openingAnimation.start();

        return () => openingAnimation.stop();
    }, [backdropOpacity, height, messageId, translateY, useNativeDriver]);

    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const destructive = useCSSVariable('--color-destructive');

    if (!message) return null;

    async function handleReactionSelection(reactionType: ReactionType) {
        if (isActionPending || !canReact) return;

        setReactionError(null);
        setIsSelectingReaction(true);
        try {
            await onSelectReaction(
                selectedReaction === reactionType ? null : reactionType,
            );
            dismiss();
        } catch (cause) {
            setReactionError(
                cause instanceof Error ? cause.message : 'Could not update the reaction.',
            );
        } finally {
            setIsSelectingReaction(false);
        }
    }

    async function handlePinToggle() {
        if (!message || isActionPending || !canPin) return;

        setPinError(null);
        setIsChangingPin(true);
        try {
            await onSetPinned(!message.isPinned);
            dismiss();
        } catch (cause) {
            setPinError(cause instanceof Error ? cause.message : 'Could not update the pin.');
        } finally {
            setIsChangingPin(false);
        }
    }

    async function handleDelete() {
        if (!message || isActionPending || !canDelete) return;

        setDeleteError(null);
        setIsDeleting(true);
        try {
            await onDelete();
            dismiss();
        } catch (cause) {
            setDeleteError(
                cause instanceof Error ? cause.message : 'Could not delete the message.',
            );
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <Modal
            visible
            transparent
            animationType="none"
            onRequestClose={() => dismiss()}
        >
            <View className="flex-1 justify-end">
                <Animated.View
                    pointerEvents="none"
                    style={{ opacity: backdropOpacity }}
                    className="absolute inset-0 bg-black/50"
                />
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss message actions"
                    onPress={() => dismiss()}
                    className="absolute inset-0"
                />
                <Animated.View
                    style={{ transform: [{ translateY }] }}
                    className="w-full rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-1"
                >
                    <View
                        {...panResponder.panHandlers}
                        accessible
                        accessibilityLabel="Swipe down to dismiss"
                        className="mb-3 h-7 items-center justify-center"
                    >
                        <View className="h-1 w-10 rounded-full bg-muted-foreground/30" />
                    </View>
                    <Text className="mb-3 text-xs font-medium text-muted-foreground">
                        {message.author} · {message.time}
                    </Text>
                    <View className="mb-3">
                        <ReactionPicker
                            selectedReaction={selectedReaction}
                            onSelectReaction={(reactionType) => void handleReactionSelection(reactionType)}
                            disabled={isActionPending || !canReact}
                            compact
                        />
                    </View>
                    {reactionError ? (
                        <Text className="mb-2 text-sm text-destructive">{reactionError}</Text>
                    ) : null}
                    {message.canEdit ? (
                        <Button
                            variant="ghost"
                            disabled={isActionPending}
                            onPress={() => dismiss(onEdit)}
                            className="h-11 w-full flex-row justify-start gap-3 rounded-lg px-3"
                        >
                            <Pencil size={17} color={mutedForeground} className="text-muted-foreground" />
                            <Text>Edit</Text>
                        </Button>
                    ) : null}
                    <Button
                        variant="ghost"
                        disabled={isActionPending || !canPin}
                        onPress={() => void handlePinToggle()}
                        className="h-11 w-full flex-row justify-start gap-3 rounded-lg px-3"
                    >
                        <Pin size={17} color={mutedForeground} className="text-muted-foreground" />
                        <Text>{isChangingPin ? 'Updating...' : message.isPinned ? 'Unpin' : 'Pin'}</Text>
                    </Button>
                    {pinError ? (
                        <Text className="mb-2 text-sm text-destructive">{pinError}</Text>
                    ) : null}
                    {message.own ? (
                        <Button
                            variant="ghost"
                            disabled={isActionPending || !canDelete}
                            onPress={() => void handleDelete()}
                            className="h-11 w-full flex-row justify-start gap-3 rounded-lg px-3"
                        >
                            <Trash2 size={17} color={destructive} className="text-destructive" />
                            <Text className="text-destructive">
                                {isDeleting ? 'Deleting...' : 'Delete'}
                            </Text>
                        </Button>
                    ) : null}
                    {deleteError ? (
                        <Text className="mb-2 text-sm text-destructive">{deleteError}</Text>
                    ) : null}
                </Animated.View>
            </View>
        </Modal>
    );
}
