import { Pin } from 'lucide-react-native';
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { ShortMessage } from '@/api/types';
import { Text } from '@/components/ui/text';

export function MessageSummaryRow({
    message,
    currentUserId,
    participantNames,
    showPin = false,
}: {
    message: ShortMessage;
    currentUserId: string | null;
    participantNames: Record<string, string>;
    showPin?: boolean;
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
        <View className="border-b border-border py-3">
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
        </View>
    );
}
