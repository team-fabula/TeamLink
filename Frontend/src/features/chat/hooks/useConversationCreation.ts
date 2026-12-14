import { useState } from 'react';

import { createGroupConversation, createPrivateConversation } from '@/api/conversations';
import type { Conversation, PublicUser } from '@/api/types';
import { MAX_OTHER_PARTICIPANTS } from '@/features/groups/constants';
import { useParticipantSearch } from './useParticipantSearch';

type ConversationType = 'individual' | 'group';

type Options = {
    currentUserId: string | null;
    onCreated: (conversation: Conversation) => void;
};

export function useConversationCreation({ currentUserId, onCreated }: Options) {
    const [conversationType, setConversationType] = useState<ConversationType>('individual');
    const [groupName, setGroupName] = useState('');
    const [selectedParticipants, setSelectedParticipants] = useState<PublicUser[]>([]);
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const participantSearchState = useParticipantSearch(currentUserId ? [currentUserId] : []);
    const {
        participantSearch,
        matchingParticipants: matchingSearchResults,
        hasSearched,
        searching,
        searchError,
    } = participantSearchState;
    const selectedIds = new Set(selectedParticipants.map((user) => user.id));
    const matchingParticipants = matchingSearchResults.filter((user) => !selectedIds.has(user.id));
    const canCreate =
        selectedParticipants.length > 0 &&
        selectedParticipants.length <= MAX_OTHER_PARTICIPANTS &&
        (conversationType === 'individual' || groupName.trim().length > 0);

    function changeParticipantSearch(value: string) {
        participantSearchState.changeParticipantSearch(value);
        setCreateError(null);
    }

    function changeConversationType(type: ConversationType) {
        setConversationType(type);
        setSelectedParticipants([]);
        setCreateError(null);
    }

    function changeGroupName(value: string) {
        setGroupName(value);
        setCreateError(null);
    }

    function toggleParticipant(user: PublicUser) {
        setCreateError(null);
        setSelectedParticipants((current) => {
            if (conversationType === 'individual') {
                return current.some((participant) => participant.id === user.id) ? [] : [user];
            }

            return current.some((participant) => participant.id === user.id)
                ? current.filter((participant) => participant.id !== user.id)
                : [...current, user];
        });
    }

    async function createConversation() {
        if (selectedParticipants.length === 0) {
            setCreateError('Pick at least one person.');
            return;
        }

        if (conversationType === 'group' && !groupName.trim()) {
            setCreateError('Enter a name for the group.');
            return;
        }

        if (selectedParticipants.length > MAX_OTHER_PARTICIPANTS) {
            setCreateError(`A group can have at most ${MAX_OTHER_PARTICIPANTS} other people.`);
            return;
        }

        setCreating(true);
        setCreateError(null);
        try {
            let conversation: Conversation;
            if (conversationType === 'individual') {
                const [participant] = selectedParticipants;
                if (!participant) {
                    setCreateError('Pick a person.');
                    setCreating(false);
                    return;
                }
                conversation = await createPrivateConversation(participant.id);
            } else {
                conversation = await createGroupConversation(
                    groupName.trim(),
                    selectedParticipants.map((participant) => participant.id),
                );
            }
            onCreated(conversation);
        } catch (cause) {
            setCreateError(cause instanceof Error ? cause.message : 'Could not create the conversation.');
        } finally {
            setCreating(false);
        }
    }

    return {
        conversationType,
        groupName,
        participantSearch,
        matchingParticipants,
        selectedParticipants,
        hasSearched,
        searching,
        creating,
        searchError,
        createError,
        canCreate,
        changeParticipantSearch,
        changeConversationType,
        changeGroupName,
        toggleParticipant,
        createConversation,
    };
}
