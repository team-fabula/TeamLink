import { useState } from 'react';
import { View } from 'react-native';

import type { PublicUser } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { MAX_ADDED_AT_ONCE } from '@/features/groups/constants';
import { useParticipantSearch } from '@/features/chat/hooks/useParticipantSearch';
import { ParticipantPicker } from './ParticipantPicker';

export function AddParticipantsContent({
    existingParticipantIds,
    onClose,
    onAddParticipants,
}: {
    existingParticipantIds: string[];
    onClose: () => void;
    onAddParticipants: (participantIds: string[]) => Promise<void>;
}) {
    const {
        participantSearch,
        matchingParticipants,
        hasSearched,
        searching,
        searchError,
        changeParticipantSearch,
    } = useParticipantSearch(existingParticipantIds);
    const [selectedParticipants, setSelectedParticipants] = useState<PublicUser[]>([]);
    const [adding, setAdding] = useState(false);
    const [addError, setAddError] = useState<string | null>(null);

    function toggleParticipant(participant: PublicUser) {
        setAddError(null);
        setSelectedParticipants((current) =>
            current.some((selected) => selected.id === participant.id)
                ? current.filter((selected) => selected.id !== participant.id)
                : [...current, participant],
        );
    }

    async function addSelectedParticipants() {
        if (selectedParticipants.length === 0 || selectedParticipants.length > MAX_ADDED_AT_ONCE) {
            return;
        }

        setAdding(true);
        setAddError(null);
        try {
            await onAddParticipants(selectedParticipants.map((participant) => participant.id));
            onClose();
        } catch (cause) {
            setAddError(cause instanceof Error ? cause.message : 'Could not add the participants.');
        } finally {
            setAdding(false);
        }
    }

    return (
        <>
            <ParticipantPicker
                title="Add people"
                search={participantSearch}
                matchingParticipants={matchingParticipants}
                selectedParticipants={selectedParticipants}
                hasSearched={hasSearched}
                searching={searching}
                searchError={searchError}
                selectionTitle={`Selected people (${selectedParticipants.length})`}
                disabled={adding}
                onSearchChange={changeParticipantSearch}
                onToggle={toggleParticipant}
            />
            {selectedParticipants.length > MAX_ADDED_AT_ONCE ? (
                <Text className="mt-2 text-sm text-destructive">
                    You can add at most {MAX_ADDED_AT_ONCE} people at once.
                </Text>
            ) : null}
            {addError ? <Text className="mt-2 text-sm text-destructive">{addError}</Text> : null}
            <View className="mt-5 flex-row justify-end gap-2">
                <Button variant="ghost" onPress={onClose} disabled={adding}>
                    <Text>Cancel</Text>
                </Button>
                <Button
                    disabled={selectedParticipants.length === 0 || selectedParticipants.length > MAX_ADDED_AT_ONCE || adding}
                    onPress={() => void addSelectedParticipants()}
                >
                    <Text>{adding ? 'Adding...' : 'Add participants'}</Text>
                </Button>
            </View>
        </>
    );
}
