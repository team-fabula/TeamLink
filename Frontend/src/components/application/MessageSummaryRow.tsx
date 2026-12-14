import { Pin, PinOff } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { ShortMessage } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

export function MessageSummaryRow({
    message,
    currentUserId,
    participantNames,
    showPin = false,
    unpinning = false,
    onSelectMessage,
    onUnpin,
}: {
    message: ShortMessage;
    currentUserId: string | null;
    participantNames: Record<string, string>;
    showPin?: boolean;
    unpinning?: boolean;
    onSelectMessage: (messageId: string) => void;
    onUnpin?: (messageId: string) => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const author =
        currentUserId && message.senderId === currentUserId
            ? 'You'
            : message.senderId
              ? participantNames[message.senderId] ?? 'Former member'
              : 'Former member';
    const time = new Date(message.createdAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

    return (
        <View className="flex-row items-start gap-2 border-b border-border py-3">
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open message from ${author} at ${time}`}
                onPress={() => onSelectMessage(message.id)}
                className="min-w-0 flex-1"
            >
                <View className="mb-1 flex-row items-center gap-1">
                    {showPin ? (
                        <Pin size={12} color={mutedForeground} className="text-muted-foreground" />
                    ) : null}
                    <Text className="text-xs text-muted-foreground">
                        {author} · {time}
                    </Text>
                </View>
                <Text numberOfLines={2}>
                    {message.content ?? (message.type === 'FILE' ? 'File attachment' : '')}
                </Text>
            </Pressable>
            {onUnpin ? (
                <Button
                    variant="ghost"
                    size="icon"
                    accessibilityLabel={`Unpin message from ${author} at ${time}`}
                    accessibilityState={{ disabled: unpinning }}
                    disabled={unpinning}
                    onPress={() => onUnpin(message.id)}
                    className="size-8 shrink-0"
                >
                    {unpinning ? (
                        <ActivityIndicator size="small" color={mutedForeground} />
                    ) : (
                        <PinOff size={16} color={mutedForeground} className="text-muted-foreground" />
                    )}
                </Button>
            ) : null}
        </View>
    );
}
