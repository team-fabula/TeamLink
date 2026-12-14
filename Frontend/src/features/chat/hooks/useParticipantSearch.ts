import { useEffect, useState } from 'react';

import { searchUsers } from '@/api/users';
import type { PublicUser } from '@/api/types';

export function useParticipantSearch(excludedIds: string[] = []) {
    const [participantSearch, setParticipantSearch] = useState('');
    const [searchResults, setSearchResults] = useState<PublicUser[]>([]);
    const [hasSearched, setHasSearched] = useState(false);
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    useEffect(() => {
        const query = participantSearch.trim();
        if (!query) return;

        let active = true;
        const timeout = setTimeout(() => {
            setSearching(true);
            setSearchError(null);
            searchUsers(query)
                .then((users) => {
                    if (!active) return;
                    setSearchResults(users);
                    setHasSearched(true);
                })
                .catch((cause: unknown) => {
                    if (!active) return;
                    setSearchResults([]);
                    setHasSearched(true);
                    setSearchError(cause instanceof Error ? cause.message : 'Could not search people.');
                })
                .finally(() => {
                    if (active) setSearching(false);
                });
        }, 250);

        return () => {
            active = false;
            clearTimeout(timeout);
        };
    }, [participantSearch]);

    const excludedIdsSet = new Set(excludedIds);
    const searchTerm = participantSearch.trim().toLowerCase();
    const matchingParticipants = searchTerm
        ? searchResults.filter(
            (user) =>
                !excludedIdsSet.has(user.id) &&
                `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm),
        )
        : [];

    function changeParticipantSearch(value: string) {
        setParticipantSearch(value);
        setSearchResults([]);
        setHasSearched(false);
        setSearching(false);
        setSearchError(null);
    }

    return {
        participantSearch,
        matchingParticipants,
        hasSearched,
        searching,
        searchError,
        changeParticipantSearch,
    };
}
