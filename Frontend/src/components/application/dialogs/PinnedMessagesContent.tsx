import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView } from 'react-native';

import { getPinnedMessages } from '@/api/conversations';
import type { ShortMessage } from '@/api/types';
import { Text } from '@/components/ui/text';
import { MessageSummaryRow } from '../MessageSummaryRow';

type PinnedMessagesState =
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'loaded'; messages: ShortMessage[] };

export function PinnedMessagesContent({
    conversationId,
    currentUserId,
    participantNames,
}: {
    conversationId: string;
    currentUserId: string | null;
    participantNames: Record<string, string>;
}) {
    const [state, setState] = useState<PinnedMessagesState>({ status: 'loading' });

    useEffect(() => {
        let active = true;

        getPinnedMessages(conversationId)
            .then((messages) => {
                if (active) setState({ status: 'loaded', messages });
            })
            .catch((cause: unknown) => {
                if (!active) return;
                setState({
                    status: 'error',
                    message: cause instanceof Error ? cause.message : 'Could not load pinned messages.',
                });
            });

        return () => {
            active = false;
        };
    }, [conversationId]);

    if (state.status === 'loading') {
        return (
            <ActivityIndicator
                accessibilityLabel="Loading pinned messages"
                className="py-4"
            />
        );
    }

    if (state.status === 'error') {
        return <Text className="py-4 text-sm text-destructive">{state.message}</Text>;
    }

    if (state.messages.length === 0) {
        return <Text className="py-4 text-sm text-muted-foreground">No pinned messages yet.</Text>;
    }

    return (
        <ScrollView
            nativeID="preview-scroll-dialog"
            showsVerticalScrollIndicator={Platform.OS === 'web' ? undefined : false}
            showsHorizontalScrollIndicator={false}
            className="max-h-72"
        >
            {state.messages.map((message) => (
                <MessageSummaryRow
                    key={message.id}
                    message={message}
                    currentUserId={currentUserId}
                    participantNames={participantNames}
                    showPin
                />
            ))}
        </ScrollView>
    );
}
