import { X } from 'lucide-react-native';
import { ActivityIndicator, Platform, Pressable, ScrollView, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { PublicUser } from '@/api/types';
import { PersonAvatar } from '@/components/application/ConversationPanels';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { getInitials } from '@/lib/initials';

function fullName(firstName: string, lastName: string) {
    return `${firstName} ${lastName}`.trim();
}

export function ParticipantPicker({
    title,
    search,
    matchingParticipants,
    selectedParticipants,
    hasSearched,
    searching,
    searchError,
    selectionTitle,
    disabled,
    onSearchChange,
    onToggle,
}: {
    title: string;
    search: string;
    matchingParticipants: PublicUser[];
    selectedParticipants: PublicUser[];
    hasSearched: boolean;
    searching: boolean;
    searchError: string | null;
    selectionTitle: string;
    disabled: boolean;
    onSearchChange: (value: string) => void;
    onToggle: (participant: PublicUser) => void;
}) {
    const mutedForeground = useCSSVariable('--color-muted-foreground');
    const selectedIds = new Set(selectedParticipants.map((participant) => participant.id));
    const selectableParticipants = matchingParticipants.filter(
        (participant) => !selectedIds.has(participant.id),
    );

    return (
        <>
            <Text className="mb-2 text-sm font-medium">{title}</Text>
            <Input
                accessibilityLabel="Search people"
                placeholder="Search people by name"
                value={search}
                onChangeText={onSearchChange}
                editable={!disabled}
                className="mb-2 h-11 bg-card"
            />
            {search.trim() ? (
                searchError ? (
                    <Text className="py-3 text-sm text-destructive">{searchError}</Text>
                ) : searching ? (
                    <View className="flex-row items-center gap-2 py-3">
                        <ActivityIndicator size="small" />
                        <Text className="text-sm text-muted-foreground">Searching people...</Text>
                    </View>
                ) : selectableParticipants.length > 0 ? (
                    <ScrollView
                        nativeID="preview-scroll-dialog"
                        showsVerticalScrollIndicator={Platform.OS === 'web' ? undefined : false}
                        showsHorizontalScrollIndicator={false}
                        className="max-h-48"
                    >
                        {selectableParticipants.map((participant) => {
                            const name = fullName(participant.firstName, participant.lastName);

                            return (
                                <Pressable
                                    key={participant.id}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Select ${name}`}
                                    disabled={disabled}
                                    onPress={() => onToggle(participant)}
                                    className="flex-row items-center gap-3 rounded-xl px-2 py-2.5"
                                >
                                    <PersonAvatar initials={getInitials(name)} sizeClassName="size-9" />
                                    <View className="min-w-0 flex-1">
                                        <Text className="text-sm" numberOfLines={1}>
                                            {name}
                                        </Text>
                                        {participant.bio ? (
                                            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                                                {participant.bio}
                                            </Text>
                                        ) : null}
                                    </View>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                ) : hasSearched ? (
                    <Text className="py-3 text-sm text-muted-foreground">No people found</Text>
                ) : null
            ) : null}
            <View className="mt-2 border-t border-border pt-3">
                <Text className="mb-2 text-sm font-medium">{selectionTitle}</Text>
                {selectedParticipants.length > 0 ? (
                    <View className="flex-row flex-wrap gap-2">
                        {selectedParticipants.map((participant) => {
                            const name = fullName(participant.firstName, participant.lastName);

                            return (
                                <Pressable
                                    key={participant.id}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Remove ${name}`}
                                    disabled={disabled}
                                    onPress={() => onToggle(participant)}
                                    className="flex-row items-center gap-2 rounded-full border border-border bg-muted py-1 pl-1 pr-2"
                                >
                                    <PersonAvatar initials={getInitials(name)} sizeClassName="size-7" />
                                    <Text className="text-xs">{name}</Text>
                                    <X size={14} color={mutedForeground} />
                                </Pressable>
                            );
                        })}
                    </View>
                ) : (
                    <Text className="text-sm text-muted-foreground">No people selected yet</Text>
                )}
            </View>
        </>
    );
}
