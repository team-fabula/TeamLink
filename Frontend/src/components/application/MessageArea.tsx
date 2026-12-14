import { Pin, Send } from 'lucide-react-native';
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type ComponentRef,
} from 'react';
import {
    ActivityIndicator,
    Animated,
    Platform,
    Pressable,
    ScrollView,
    useWindowDimensions,
    View,
} from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { HistoryCursor } from '@/api/conversations';
import type { Message, ReactionType } from '@/api/types';
import {
    MessageActionControls,
    MessageActionSheet,
    REACTION_OPTIONS,
    type MessageActionSheetMessage,
    type MessagePopoverType,
} from '@/components/application/MessageActions';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { MESSAGE_GROUP_WINDOW_MS } from '@/features/groups/constants';

type OpenMessagePopover = {
    messageId: string;
    type: MessagePopoverType;
} | null;

type MessageListProps = {
    messages: Message[];
    currentUserId: string | null;
    participantNames: Record<string, string>;
    loading: boolean;
    error: string | null;
    olderCursor: HistoryCursor | null;
    loadingOlder: boolean;
    olderError: string | null;
    messageNavigationTargetId: string | null;
    onLoadOlder: () => Promise<void>;
    onMessageNavigationHandled: () => void;
    onChangeReaction: (messageId: string, reactionType: ReactionType | null) => Promise<void>;
    onSetMessagePinned: (messageId: string, isPinned: boolean) => Promise<void>;
    onDeleteMessage: (messageId: string) => Promise<void>;
    onEditMessage: (messageId: string, content: string) => Promise<void>;
};

function canGroupMessages(previous: Message, current: Message) {
    if (
        previous.senderId === null ||
        previous.senderId !== current.senderId ||
        previous.type !== 'TEXT' ||
        current.type !== 'TEXT' ||
        previous.isDeleted ||
        current.isDeleted ||
        previous.editedAt !== null ||
        current.editedAt !== null ||
        previous.reactions.length > 0
    ) {
        return false;
    }

    const previousDate = new Date(previous.createdAt);
    const currentDate = new Date(current.createdAt);
    const elapsed = currentDate.getTime() - previousDate.getTime();

    return (
        elapsed >= 0 &&
        elapsed < MESSAGE_GROUP_WINDOW_MS &&
        previousDate.toDateString() === currentDate.toDateString()
    );
}

function useFlashOpacity(version: number) {
    const [opacity] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (version === 0) {
            opacity.setValue(0);
            return;
        }

        const animation = startFlashAnimation(opacity);
        return () => animation.stop();
    }, [opacity, version]);

    return opacity;
}

function startFlashAnimation(opacity: Animated.Value) {
    opacity.stopAnimation();
    opacity.setValue(0);
    const animation = Animated.sequence([
        Animated.timing(opacity, {
            toValue: 0.65,
            duration: 140,
            useNativeDriver: true,
        }),
        Animated.timing(opacity, {
            toValue: 0,
            duration: 720,
            useNativeDriver: true,
        }),
    ]);
    animation.start();
    return animation;
}

function formatMessageTime(createdAt: string) {
    const date = new Date(createdAt);
    const now = new Date();
    const isToday =
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate();
    const time = date.toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
    });

    if (isToday) return time;

    const dateLabel = date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
    });
    return `${dateLabel} ${time}`;
}

type WebKeyPressEvent = {
    nativeEvent: {
        key: string;
        shiftKey?: boolean;
        ctrlKey?: boolean;
        metaKey?: boolean;
        isComposing?: boolean;
    };
    preventDefault: () => void;
};

function InlineMessageEditor({
    initialContent,
    isPinned,
    onSave,
    onCancel,
}: {
    initialContent: string;
    isPinned: boolean;
    onSave: (content: string) => Promise<void>;
    onCancel: () => void;
}) {
    const [draft, setDraft] = useState(initialContent);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function saveMessage() {
        const content = draft.trim();
        if (!content || content === initialContent.trim() || saving) return;

        setSaving(true);
        setError(null);
        try {
            await onSave(content);
            onCancel();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Could not edit the message.');
        } finally {
            setSaving(false);
        }
    }

    function handleWebKeyPress(event: WebKeyPressEvent) {
        if (saving || event.nativeEvent.isComposing) return;

        if (event.nativeEvent.key === 'Escape') {
            event.preventDefault();
            onCancel();
            return;
        }

        if (
            event.nativeEvent.key !== 'Enter' ||
            event.nativeEvent.shiftKey ||
            !(event.nativeEvent.ctrlKey || event.nativeEvent.metaKey)
        ) {
            return;
        }

        event.preventDefault();
        void saveMessage();
    }

    return (
        <View
            style={{ maxWidth: '90%' }}
            className="w-full rounded-2xl border border-border bg-card p-3"
        >
            {isPinned ? (
                <View className="mb-2 flex-row items-center gap-1">
                    <Pin size={12} className="text-muted-foreground" />
                    <Text className="text-[10px] text-muted-foreground">Pinned</Text>
                </View>
            ) : null}
            <Textarea
                accessibilityLabel="Edit message"
                autoFocus
                value={draft}
                onChangeText={(value) => {
                    setDraft(value);
                    setError(null);
                }}
                onKeyPress={Platform.OS === 'web' ? handleWebKeyPress : undefined}
                maxLength={4000}
                editable={!saving}
                className="min-h-24 max-h-48 rounded-xl bg-secondary px-3 py-2 text-sm"
            />
            <View className="mt-2 flex-row justify-end gap-2">
                <Button
                    variant="ghost"
                    disabled={saving}
                    onPress={onCancel}
                    className="h-9 px-3"
                >
                    <Text>Cancel</Text>
                </Button>
                <Button
                    disabled={
                        saving ||
                        !draft.trim() ||
                        draft.trim() === initialContent.trim()
                    }
                    onPress={() => void saveMessage()}
                    className="h-9 px-3"
                >
                    {saving ? <ActivityIndicator size="small" /> : null}
                    <Text>{saving ? 'Saving...' : 'Save'}</Text>
                </Button>
            </View>
            {error ? <Text className="mt-2 text-sm text-destructive">{error}</Text> : null}
        </View>
    );
}

function MessageRow({
    message,
    currentUserId,
    participantNames,
    isGroupedWithPrevious,
    isGroupedWithNext,
    highlightVersion,
    editingMessageId,
    activeMessageActionsId,
    isCompact,
    openMessagePopover,
    onMessageHover,
    onOpenCompactMenu,
    onChangeReaction,
    onSetMessagePinned,
    onDeleteMessage,
    onStartEditing,
    onCancelEditing,
    onSaveMessageEdit,
    onMessageLayout,
    onToggleMessageActions,
    onToggleMessagePopover,
    onCloseMessagePopover,
}: {
    message: Message;
    currentUserId: string | null;
    participantNames: Record<string, string>;
    isGroupedWithPrevious: boolean;
    isGroupedWithNext: boolean;
    highlightVersion: number;
    editingMessageId: string | null;
    activeMessageActionsId: string | null;
    isCompact: boolean;
    openMessagePopover: OpenMessagePopover;
    onMessageHover: (messageId: string) => void;
    onOpenCompactMenu: (messageId: string) => void;
    onChangeReaction: (messageId: string, reactionType: ReactionType | null) => Promise<void>;
    onSetMessagePinned: (messageId: string, isPinned: boolean) => Promise<void>;
    onDeleteMessage: (messageId: string) => Promise<void>;
    onStartEditing: (messageId: string) => void;
    onCancelEditing: () => void;
    onSaveMessageEdit: (messageId: string, content: string) => Promise<void>;
    onMessageLayout: (messageId: string, y: number) => void;
    onToggleMessageActions: (messageId: string) => void;
    onToggleMessagePopover: (messageId: string, type: MessagePopoverType) => void;
    onCloseMessagePopover: () => void;
}) {
    const highlightOpacity = useFlashOpacity(highlightVersion);
    const isOwnMessage = currentUserId !== null && message.senderId === currentUserId;
    const canEdit =
        isOwnMessage &&
        message.type === 'TEXT' &&
        !message.isDeleted &&
        message.content !== null;
    const isEditing = editingMessageId === message.id && canEdit;
    const author = isOwnMessage
        ? null
        : message.senderId
          ? participantNames[message.senderId] ?? 'Former member'
          : 'Former member';
    const time = formatMessageTime(message.createdAt);
    const isActive = !isCompact && activeMessageActionsId === message.id;
    const messagePopover =
        openMessagePopover && openMessagePopover.messageId === message.id
            ? openMessagePopover.type
            : null;
    const selectedReaction =
        currentUserId === null
            ? null
            : message.reactions.find((reaction) => reaction.userId === currentUserId)
                  ?.reactionType ?? null;
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const reactions = message.isDeleted
        ? []
        : REACTION_OPTIONS.map((option) => ({
              ...option,
              count: message.reactions.filter(
                  (reaction) => reaction.reactionType === option.type,
              ).length,
          })).filter((reaction) => reaction.count > 0);

    return (
        <Pressable
            onLayout={(event) => onMessageLayout(message.id, event.nativeEvent.layout.y)}
            onHoverIn={isCompact ? undefined : () => onMessageHover(message.id)}
            style={{ zIndex: messagePopover ? 50 : 0 }}
            className={`group relative w-full ${isGroupedWithNext ? 'mb-1' : 'mb-5'} ${isOwnMessage ? 'items-end' : 'items-start'}`}
        >
            {!isGroupedWithPrevious ? (
                <Text className={`mb-1.5 text-xs font-medium text-muted-foreground ${isOwnMessage ? 'mr-1 text-right' : 'ml-1'}`}>
                    {author && `${author} · `}{time}{message.editedAt && !message.isDeleted ? ' · edited' : ''}
                </Text>
            ) : null}
            <View className={`w-full flex-row items-center gap-1 ${isOwnMessage ? 'flex-row-reverse' : ''}`}>
                {isEditing ? (
                    <InlineMessageEditor
                        initialContent={message.content ?? ''}
                        isPinned={message.isPinned}
                        onSave={(content) => onSaveMessageEdit(message.id, content)}
                        onCancel={onCancelEditing}
                    />
                ) : (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                            isCompact
                                ? `Show actions for ${author || 'Your'}s message`
                                : isActive
                                  ? 'Hide message actions'
                                  : 'Show message actions'
                        }
                        onPress={isCompact ? undefined : () => onToggleMessageActions(message.id)}
                        onLongPress={isCompact ? () => onOpenCompactMenu(message.id) : undefined}
                        style={{ maxWidth: '78%' }}
                        className={`relative rounded-2xl px-4 py-3 ${isOwnMessage ? 'rounded-tr-sm bg-primary' : 'rounded-tl-sm bg-muted'}`}
                    >
                        {message.isPinned ? (
                            <View className="mb-1 flex-row items-center gap-1">
                                <Pin size={12} color={mutedForeground} className="text-muted-foreground" />
                                <Text className="text-[10px] text-muted-foreground">Pinned</Text>
                            </View>
                        ) : null}
                        <Text
                            className={`leading-5 text-sm ${isOwnMessage ? 'text-primary-foreground' : ''} ${message.isDeleted ? 'italic' : ''}`}
                        >
                            {message.isDeleted ? 'This message was deleted' : (message.content ?? '')}
                        </Text>
                        <Animated.View
                            pointerEvents="none"
                            style={{ opacity: highlightOpacity }}
                            className="absolute inset-0 rounded-2xl border-2 border-amber-300"
                        />
                    </Pressable>
                )}

                {!isEditing ? (
                    <View
                        nativeID={`message-action-controls-${message.id}`}
                        className={`shrink-0 ${isCompact ? 'hidden' : `flex-row items-center gap-0.5 ${isActive ? 'opacity-100' : 'opacity-0 md:group-hover:opacity-100'}`}`}
                    >
                        <MessageActionControls
                            message={message}
                            author={author ?? 'your'}
                            isOwnMessage={isOwnMessage}
                            openPopover={messagePopover}
                            selectedReaction={selectedReaction}
                            canReact={currentUserId !== null && !message.isDeleted}
                            canPin={currentUserId !== null && !message.isDeleted}
                            onChangeReaction={(reactionType) =>
                                onChangeReaction(message.id, reactionType)
                            }
                            onSetPinned={(isPinned) => onSetMessagePinned(message.id, isPinned)}
                            canDelete={currentUserId !== null && isOwnMessage && !message.isDeleted}
                            onDelete={() => onDeleteMessage(message.id)}
                            canEdit={canEdit}
                            onEdit={() => onStartEditing(message.id)}
                            onTogglePopover={(type) => onToggleMessagePopover(message.id, type)}
                            onClosePopover={onCloseMessagePopover}
                        />
                    </View>
                ) : null}
            </View>

            {reactions.length > 0 ? (
                <View
                style={{ marginTop: -6 }}
                className={`flex-row mx-1 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                >
                    <View className="flex-row items-center rounded-full bg-background border border-border py-0.5 px-1.5">
                        {reactions.map((reaction) => (
                            <View
                                key={reaction.type}
                                accessible
                                accessibilityLabel={`${reaction.label} reaction, ${reaction.count}`}
                                className="h-6 flex-row items-center justify-center rounded-md px-1"
                            >
                                <Text className="text-[11px]">
                                    {reaction.emoji} {reaction.count}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            ) : null}
        </Pressable>
    );
}

type PendingScrollBehavior = 'initial' | 'append' | 'prepend' | 'none';

export function MessageList({
    messages,
    currentUserId,
    participantNames,
    loading,
    error,
    olderCursor,
    loadingOlder,
    olderError,
    messageNavigationTargetId,
    onLoadOlder,
    onMessageNavigationHandled,
    onChangeReaction,
    onSetMessagePinned,
    onDeleteMessage,
    onEditMessage,
}: MessageListProps) {
    const { width } = useWindowDimensions();
    const isCompact = Platform.OS !== 'web' || width < 768;

    const messagesScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
    const previousMessageIdsRef = useRef<string[] | null>(null);
    const messageOffsetsRef = useRef(new Map<string, number>());

    const previousContentHeightRef = useRef(0);
    const scrollOffsetRef = useRef(0);
    const isAtBottomRef = useRef(true);
    const pendingScrollBehaviorRef = useRef<PendingScrollBehavior>('initial');

    const [openMessagePopover, setOpenMessagePopover] = useState<OpenMessagePopover>(null);
    const [activeMessageActionsId, setActiveMessageActionsId] = useState<string | null>(null);
    const [compactActionMessageId, setCompactActionMessageId] = useState<string | null>(null);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [highlightedMessage, setHighlightedMessage] = useState<{
        id: string | null;
        version: number;
    }>({ id: null, version: 0 });
    const [messageLayoutVersion, setMessageLayoutVersion] = useState(0);
    const compactActionMessage = messages.find(
        (message) => message.id === compactActionMessageId,
    ) ?? null;
    const compactSelectedReaction =
        currentUserId && compactActionMessage
            ? compactActionMessage.reactions.find(
                  (reaction) => reaction.userId === currentUserId,
              )?.reactionType ?? null
            : null;
    const compactActionSheetMessage: MessageActionSheetMessage | null =
        compactActionMessage
            ? {
                  id: compactActionMessage.id,
                  author:
                      currentUserId && compactActionMessage.senderId === currentUserId
                          ? 'You'
                          : compactActionMessage.senderId
                            ? participantNames[compactActionMessage.senderId] ?? 'Former member'
                            : 'Former member',
                  time: formatMessageTime(compactActionMessage.createdAt),
                  own:
                      currentUserId !== null &&
                      compactActionMessage.senderId === currentUserId,
                  isDeleted: compactActionMessage.isDeleted,
                  isPinned: compactActionMessage.isPinned,
                  canEdit:
                      currentUserId !== null &&
                      compactActionMessage.senderId === currentUserId &&
                      compactActionMessage.type === 'TEXT' &&
                      compactActionMessage.content !== null &&
                      !compactActionMessage.isDeleted,
              }
            : null;

    const flashMessage = useCallback((messageId: string) => {
        setHighlightedMessage((current) => ({
            id: messageId,
            version: current.version + 1,
        }));
    }, []);
    const recordMessageLayout = useCallback(
        (messageId: string, y: number) => {
            messageOffsetsRef.current.set(messageId, y);
            if (messageId === messageNavigationTargetId) {
                setMessageLayoutVersion((current) => current + 1);
            }
        },
        [messageNavigationTargetId],
    );

    async function changeCompactMessageReaction(reactionType: ReactionType | null) {
        if (!compactActionMessage || !currentUserId) {
            throw new Error('Sign in before reacting to messages.');
        }
        await onChangeReaction(compactActionMessage.id, reactionType);
    }

    async function changeCompactMessagePin(isPinned: boolean) {
        if (!compactActionMessage || !currentUserId) {
            throw new Error('Sign in before pinning messages.');
        }
        await onSetMessagePinned(compactActionMessage.id, isPinned);
    }

    async function deleteCompactMessage() {
        if (
            !compactActionMessage ||
            !currentUserId ||
            compactActionMessage.senderId !== currentUserId ||
            compactActionMessage.isDeleted
        ) {
            throw new Error('You can only delete your own active messages.');
        }
        await onDeleteMessage(compactActionMessage.id);
    }

    // Scroll behavior logic
    useLayoutEffect(() => {
        const currentMessageIds = messages.map((message) => message.id);
        const previousMessageIds = previousMessageIdsRef.current;

        if (!previousMessageIds) {
            pendingScrollBehaviorRef.current = 'initial';
        } else if (currentMessageIds.length > previousMessageIds.length) {
            const previousIdsArePrefix = previousMessageIds.every(
                (id, index) => currentMessageIds[index] === id,
            );
            const previousIdsAreSuffix = previousMessageIds.every(
                (id, index) =>
                    currentMessageIds[currentMessageIds.length - previousMessageIds.length + index] === id,
            );

            if (previousMessageIds.length > 0 && previousIdsAreSuffix) {
                pendingScrollBehaviorRef.current = 'prepend';
            } else if (previousIdsArePrefix) {
                pendingScrollBehaviorRef.current = isAtBottomRef.current ? 'append' : 'none';
            } else {
                pendingScrollBehaviorRef.current = isAtBottomRef.current ? 'append' : 'none';
            }
        } else {
            pendingScrollBehaviorRef.current = 'none';
        }

        previousMessageIdsRef.current = currentMessageIds;
    }, [messages]);

    useEffect(() => {
        if (!messageNavigationTargetId || loading || error || loadingOlder) return;

        const targetIsLoaded = messages.some(
            (message) => message.id === messageNavigationTargetId,
        );
        if (targetIsLoaded) {
            const targetOffset = messageOffsetsRef.current.get(messageNavigationTargetId);
            if (targetOffset === undefined) return;

            messagesScrollRef.current?.scrollTo({
                x: 0,
                y: Math.max(0, targetOffset - 24),
                animated: true,
            });
            flashMessage(messageNavigationTargetId);
            onMessageNavigationHandled();
            return;
        }

        if (olderCursor) {
            messagesScrollRef.current?.scrollTo({ x: 0, y: 0, animated: true });
        }
        onMessageNavigationHandled();
    }, [
        error,
        flashMessage,
        loading,
        loadingOlder,
        messageLayoutVersion,
        messageNavigationTargetId,
        messages,
        olderCursor,
        onMessageNavigationHandled,
    ]);

    // Popup dismissal logic
    useEffect(() => {
        if (Platform.OS !== 'web' || (!openMessagePopover && !activeMessageActionsId)) {
            return;
        }

        function dismissOnOutsidePointer(event: PointerEvent) {
            const target = event.target;
            if (
                target instanceof Element &&
                !target.closest(
                    '#message-popover, [id^="message-action-controls-"]',
                )
            ) {
                setOpenMessagePopover(null);
                setActiveMessageActionsId(null);
            }
        }

        document.addEventListener('pointerdown', dismissOnOutsidePointer, true);
        return () => document.removeEventListener('pointerdown', dismissOnOutsidePointer, true);
    }, [activeMessageActionsId, openMessagePopover]);

    function dismissMessageActions() {
        setOpenMessagePopover(null);
        setActiveMessageActionsId(null);
        setCompactActionMessageId(null);
    }

    function startEditingMessage(messageId: string) {
        const message = messages.find((item) => item.id === messageId);
        if (
            !message ||
            message.senderId !== currentUserId ||
            message.type !== 'TEXT' ||
            message.content === null ||
            message.isDeleted
        ) {
            return;
        }

        setEditingMessageId(messageId);
        dismissMessageActions();
    }

    function handleMessageHover(messageId: string) {
        if (isCompact) return;

        setOpenMessagePopover((current) =>
            current?.messageId === messageId ? current : null,
        );
        setActiveMessageActionsId((current) => (current === messageId ? current : null));
    }

    function openCompactMenu(messageId: string) {
        setCompactActionMessageId(messageId);
    }

    function toggleMessageActions(messageId: string) {
        const closingActions = activeMessageActionsId === messageId;
        setActiveMessageActionsId(closingActions ? null : messageId);
        if (closingActions) {
            dismissMessageActions();
        } else if (openMessagePopover?.messageId !== messageId) {
            setOpenMessagePopover(null);
        }
    }

    function toggleMessagePopover(messageId: string, type: MessagePopoverType) {
        setActiveMessageActionsId(messageId);
        setOpenMessagePopover((current) =>
            current?.messageId === messageId && current.type === type
                ? null
                : { messageId, type },
        );
    }

    function closeMessagePopover() {
        setOpenMessagePopover(null);
        setActiveMessageActionsId(null);
    }

    if (loading) {
        return (
            <View className="min-h-0 flex-1 items-center justify-center gap-2">
                <ActivityIndicator size="small" />
                <Text className="text-sm text-muted-foreground">Loading messages...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View className="min-h-0 flex-1 items-center justify-center px-6">
                <Text className="text-sm text-destructive">{error}</Text>
            </View>
        );
    }

    if (messages.length === 0 && !olderCursor) {
        return (
            <View className="min-h-0 flex-1 items-center justify-center gap-1">
                <Text className="text-sm font-semibold">No messages yet</Text>
                <Text className="text-sm text-muted-foreground">
                    Messages in this conversation will appear here
                </Text>
            </View>
        );
    }

    return (
        <View className="min-h-0 flex-1">
            <ScrollView
                ref={messagesScrollRef}
                nativeID="preview-scroll-messages"
                showsVerticalScrollIndicator={Platform.OS === 'web' ? undefined : false}
                showsHorizontalScrollIndicator={false}
                onScroll={(event) => {
                    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
                    scrollOffsetRef.current = contentOffset.y;
                    isAtBottomRef.current =
                        contentSize.height - layoutMeasurement.height - contentOffset.y <= 48;
                }}
                scrollEventThrottle={16}
                onContentSizeChange={(_width, height) => {
                    const previousHeight = previousContentHeightRef.current;
                    const behavior = pendingScrollBehaviorRef.current;
                    previousContentHeightRef.current = height;
                    pendingScrollBehaviorRef.current = 'none';

                    if (behavior === 'initial') {
                        messagesScrollRef.current?.scrollToEnd({ animated: false });
                    } else if (behavior === 'append' && isAtBottomRef.current) {
                        messagesScrollRef.current?.scrollToEnd({ animated: true });
                    } else if (behavior === 'prepend' && height > previousHeight) {
                        messagesScrollRef.current?.scrollTo({
                            x: 0,
                            y: scrollOffsetRef.current + height - previousHeight,
                            animated: false,
                        });
                    }
                }}
                className="min-h-0 flex-1"
                contentContainerClassName="justify-end px-4 pt-6 md:px-8"
            >
                {olderCursor ? (
                    <View className="mb-6 items-center gap-2">
                        <Button
                            variant="outline"
                            disabled={loadingOlder}
                            onPress={() => void onLoadOlder()}
                        >
                            {loadingOlder ? <ActivityIndicator size="small" /> : null}
                            <Text>{loadingOlder ? 'Loading older messages...' : 'Load older messages'}</Text>
                        </Button>
                        {olderError ? (
                            <Text className="text-sm text-destructive">{olderError}</Text>
                        ) : null}
                    </View>
                ) : null}
                {/* Date separator */}
                {/* <View className="mb-7 flex-row items-center gap-3">
                    <View className="h-px flex-1 bg-border" />
                    <Text className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Today · 10:18 AM
                    </Text>
                    <View className="h-px flex-1 bg-border" />
                </View> */}

                {messages.map((message, index) => {
                    const previousMessage = index > 0 ? messages[index - 1] : undefined;
                    const nextMessage =
                        index < messages.length - 1 ? messages[index + 1] : undefined;

                    return (
                        <MessageRow
                            key={message.id}
                            message={message}
                            currentUserId={currentUserId}
                            participantNames={participantNames}
                            isGroupedWithPrevious={
                                previousMessage !== undefined &&
                                canGroupMessages(previousMessage, message)
                            }
                            isGroupedWithNext={
                                nextMessage !== undefined && canGroupMessages(message, nextMessage)
                            }
                            highlightVersion={
                                highlightedMessage.id === message.id
                                    ? highlightedMessage.version
                                    : 0
                            }
                            onMessageLayout={recordMessageLayout}
                            editingMessageId={editingMessageId}
                            activeMessageActionsId={activeMessageActionsId}
                            isCompact={isCompact}
                            openMessagePopover={openMessagePopover}
                            onMessageHover={handleMessageHover}
                            onOpenCompactMenu={openCompactMenu}
                            onChangeReaction={onChangeReaction}
                            onSetMessagePinned={onSetMessagePinned}
                            onDeleteMessage={onDeleteMessage}
                            onStartEditing={startEditingMessage}
                            onCancelEditing={() => setEditingMessageId(null)}
                            onSaveMessageEdit={onEditMessage}
                            onToggleMessageActions={toggleMessageActions}
                            onToggleMessagePopover={toggleMessagePopover}
                            onCloseMessagePopover={closeMessagePopover}
                        />
                    );
                })}
            </ScrollView>
            <MessageActionSheet
                message={isCompact ? compactActionSheetMessage : null}
                selectedReaction={compactSelectedReaction}
                canReact={currentUserId !== null && !compactActionMessage?.isDeleted}
                onSelectReaction={changeCompactMessageReaction}
                canPin={currentUserId !== null && !compactActionMessage?.isDeleted}
                onSetPinned={changeCompactMessagePin}
                canDelete={
                    currentUserId !== null &&
                    compactActionMessage?.senderId === currentUserId &&
                    !compactActionMessage.isDeleted
                }
                onDelete={deleteCompactMessage}
                onEdit={() => {
                    if (compactActionMessage) startEditingMessage(compactActionMessage.id);
                }}
                onClose={dismissMessageActions}
            />
        </View>
    );
}

type MessageComposerProps = {
    conversationName: string;
    sending: boolean;
    sendError: string | null;
    typingText: string | null;
    onSendMessage: (content: string) => Promise<Message | null>;
    onMessageSent: (message: Message) => void;
    onClearSendError: () => void;
    onTyping: () => void;
};

export function MessageComposer({
    conversationName,
    sending,
    sendError,
    typingText,
    onSendMessage,
    onMessageSent,
    onClearSendError,
    onTyping,
}: MessageComposerProps) {
    const [draft, setDraft] = useState('');
    const [height, setHeight] = useState(44);
    const [sendButtonHovered, setSendButtonHovered] = useState(false);
    const primary = useCSSVariable('--color-primary');
    const primaryForeground = useCSSVariable('--color-primary-foreground');

    async function submitMessage() {
        const content = draft.trim();
        if (!content || sending) return;

        const message = await onSendMessage(content);
        if (!message) return;

        setDraft((current) => (current === draft ? '' : current));
        onMessageSent(message);
    }

    function handleWebKeyPress(event: WebKeyPressEvent) {
        if (
            event.nativeEvent.key !== 'Enter' ||
            event.nativeEvent.shiftKey ||
            event.nativeEvent.isComposing
        ) {
            return;
        }

        event.preventDefault();
        void submitMessage();
    }

    return (
        <View className="bg-card md:bg-transparent md:mx-4 md:mb-4 md:rounded-lg p-3 md:p-0">
            {typingText ? (
                <Text className="mb-1 px-2 text-[0.7rem] text-muted-foreground">{typingText}</Text>
            ) : null}
            {sendError ? (
                <Text className="mb-2 text-sm text-destructive">{sendError}</Text>
            ) : null}
            <View className="flex-row items-end gap-3">
                <Textarea
                    accessibilityLabel="Message composer"
                    placeholder={`Write a message to ${conversationName}...`}
                    value={draft}
                    onChangeText={(value) => {
                        setDraft(value);
                        onClearSendError();
                        if (value.trim()) onTyping();
                    }}
                    onContentSizeChange={(event) =>
                        setHeight(Math.min(128, Math.max(44, event.nativeEvent.contentSize.height + 12)))
                    }
                    onKeyPress={Platform.OS === 'web' ? handleWebKeyPress : undefined}
                    onSubmitEditing={() => void submitMessage()}
                    numberOfLines={1}
                    maxLength={4000}
                    submitBehavior="submit"
                    returnKeyType="send"
                    editable={!sending}
                    style={Platform.OS === 'web' ? undefined : { height }}
                    className="min-h-11 max-h-32 min-w-0 flex-1 rounded-2xl bg-secondary! px-4 py-2 md:py-4 text-sm"
                />
                <Button
                    accessibilityLabel={sending ? 'Sending message' : 'Send message'}
                    disabled={!draft.trim() || sending}
                    onHoverIn={Platform.OS === 'web' ? () => setSendButtonHovered(true) : undefined}
                    onHoverOut={Platform.OS === 'web' ? () => setSendButtonHovered(false) : undefined}
                    onPressIn={Platform.OS !== 'web' ? () => setSendButtonHovered(true) : undefined}
                    onPressOut={Platform.OS !== 'web' ? () => setSendButtonHovered(false) : undefined}
                    onPress={() => void submitMessage()}
                    className="h-full! gap-2 rounded-2xl px-0 bg-transparent!"
                >
                    {sending ? (
                        <ActivityIndicator size="small" color={primary} />
                    ) : (
                        <Send
                            style={{ width: 24, height: 24 }}
                            size={28}
                            fill={sendButtonHovered ? primaryForeground : primary}
                            strokeWidth={0}
                        />
                    )}
                </Button>
            </View>
        </View>
    );
}
