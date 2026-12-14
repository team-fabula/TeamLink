import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, View } from 'react-native';

import { searchMessages } from '@/api/conversations';
import type { ShortMessage } from '@/api/types';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { MessageSummaryRow } from '../MessageSummaryRow';

type SearchState =
    | { status: 'idle' }
    | { status: 'pending' }
    | { status: 'searching' }
    | { status: 'error'; message: string }
    | { status: 'success'; messages: ShortMessage[] };

export function SearchMessagesContent({
    conversationId,
    currentUserId,
    participantNames,
    onSelectMessage,
}: {
    conversationId: string;
    currentUserId: string | null;
    participantNames: Record<string, string>;
    onSelectMessage: (messageId: string) => void;
}) {
    const [query, setQuery] = useState('');
    const [searchState, setSearchState] = useState<SearchState>({ status: 'idle' });

    useEffect(() => {
        const searchTerm = query.trim();
        if (!searchTerm || searchTerm.length > 200) return;

        let active = true;
        const timeout = setTimeout(() => {
            setSearchState({ status: 'searching' });
            searchMessages(conversationId, searchTerm)
                .then((messages) => {
                    if (active) setSearchState({ status: 'success', messages });
                })
                .catch((cause: unknown) => {
                    if (!active) return;
                    setSearchState({
                        status: 'error',
                        message: cause instanceof Error ? cause.message : 'Could not search messages.',
                    });
                });
        }, 250);

        return () => {
            active = false;
            clearTimeout(timeout);
        };
    }, [conversationId, query]);

    function changeQuery(value: string) {
        const searchTerm = value.trim();
        setQuery(value);

        if (!searchTerm) {
            setSearchState({ status: 'idle' });
        } else if (searchTerm.length > 200) {
            setSearchState({
                status: 'error',
                message: 'Search terms must be 200 characters or fewer.',
            });
        } else {
            setSearchState({ status: 'pending' });
        }
    }

    return (
        <>
            <Input
                accessibilityLabel="Search messages"
                placeholder="Search in this conversation"
                value={query}
                onChangeText={changeQuery}
                autoFocus
                maxLength={200}
                className="mb-3 h-11 bg-card"
            />
            {searchState.status === 'idle' ? (
                <Text className="py-4 text-sm text-muted-foreground">
                    Type a word or phrase to find a message.
                </Text>
            ) : searchState.status === 'error' ? (
                <Text className="py-4 text-sm text-destructive">{searchState.message}</Text>
            ) : searchState.status === 'success' ? (
                searchState.messages.length > 0 ? (
                    <ScrollView
                        nativeID="preview-scroll-dialog"
                        showsVerticalScrollIndicator={Platform.OS === 'web' ? undefined : false}
                        showsHorizontalScrollIndicator={false}
                        className="max-h-72"
                    >
                        {searchState.messages.map((message) => (
                            <MessageSummaryRow
                                key={message.id}
                                message={message}
                                currentUserId={currentUserId}
                                participantNames={participantNames}
                                onSelectMessage={onSelectMessage}
                            />
                        ))}
                    </ScrollView>
                ) : (
                    <Text className="py-4 text-sm text-muted-foreground">No matching messages.</Text>
                )
            ) : (
                <View className="flex-row items-center gap-2 py-4">
                    <ActivityIndicator size="small" />
                    <Text className="text-sm text-muted-foreground">Searching messages...</Text>
                </View>
            )}
        </>
    );
}
