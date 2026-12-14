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
    onSelectMessage,
    onUnpinMessage,
}: {
    conversationId: string;
    currentUserId: string | null;
    participantNames: Record<string, string>;
    onSelectMessage: (messageId: string) => void;
    onUnpinMessage: (messageId: string) => Promise<void>;
}) {
    const [state, setState] = useState<PinnedMessagesState>({ status: 'loading' });
    const [unpinningMessageId, setUnpinningMessageId] = useState<string | null>(null);
    const [unpinError, setUnpinError] = useState<string | null>(null);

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

    async function unpinMessage(messageId: string) {
        if (unpinningMessageId) return;

        setUnpinningMessageId(messageId);
        setUnpinError(null);
        try {
            await onUnpinMessage(messageId);
            setState((current) =>
                current.status === 'loaded'
                    ? {
                          ...current,
                          messages: current.messages.filter((message) => message.id !== messageId),
                      }
                    : current,
            );
        } catch (cause) {
            setUnpinError(
                cause instanceof Error ? cause.message : 'Could not unpin the message.',
            );
        } finally {
            setUnpinningMessageId(null);
        }
    }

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
        <>
            {unpinError ? <Text className="mb-2 text-sm text-destructive">{unpinError}</Text> : null}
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
                        unpinning={unpinningMessageId !== null}
                        onSelectMessage={onSelectMessage}
                        onUnpin={(messageId) => void unpinMessage(messageId)}
                    />
                ))}
            </ScrollView>
        </>
    );
}
