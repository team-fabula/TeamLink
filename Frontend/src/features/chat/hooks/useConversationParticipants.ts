import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { getConversationParticipants } from '@/api/conversations';
import type { Participant, ParticipantRole } from '@/api/types';

type ParticipantsState = {
    conversationId: string | null;
    participants: Participant[];
    loading: boolean;
    error: string | null;
};

export function useConversationParticipants(conversationId: string | null, enabled: boolean) {
    const [participantsState, setParticipantsState] = useState<ParticipantsState>({
        conversationId: null,
        participants: [],
        loading: false,
        error: null,
    });
    const activeConversationIdRef = useRef(conversationId);
    useLayoutEffect(() => {
        activeConversationIdRef.current = conversationId;
    }, [conversationId]);

    const participants =
        participantsState.conversationId === conversationId ? participantsState.participants : [];
    const participantsLoading = Boolean(
        enabled &&
        conversationId &&
        (participantsState.conversationId !== conversationId || participantsState.loading),
    );
    const participantsError =
        participantsState.conversationId === conversationId ? participantsState.error : null;

    useEffect(() => {
        if (!enabled || !conversationId) return;

        let active = true;
        setParticipantsState({
            conversationId,
            participants: [],
            loading: true,
            error: null,
        });

        getConversationParticipants(conversationId)
            .then((loadedParticipants) => {
                if (!active) return;
                setParticipantsState({
                    conversationId,
                    participants: loadedParticipants,
                    loading: false,
                    error: null,
                });
            })
            .catch((cause: unknown) => {
                if (!active) return;
                setParticipantsState({
                    conversationId,
                    participants: [],
                    loading: false,
                    error:
                        cause instanceof Error ? cause.message : 'Could not load conversation participants.',
                });
            });

        return () => {
            active = false;
        };
    }, [conversationId, enabled]);

    const updateParticipantRole = useCallback(
        (targetConversationId: string, participantId: string, role: ParticipantRole) => {
            setParticipantsState((current) =>
                current.conversationId !== targetConversationId
                    ? current
                    : {
                        ...current,
                        participants: current.participants.map((participant) =>
                            participant.userId === participantId ? { ...participant, role } : participant,
                        ),
                    },
            );
        },
        [],
    );

    const removeConversationParticipant = useCallback(
        (targetConversationId: string, participantId: string) => {
            setParticipantsState((current) =>
                current.conversationId !== targetConversationId
                    ? current
                    : {
                        ...current,
                        participants: current.participants.filter(
                            (participant) => participant.userId !== participantId,
                        ),
                    },
            );
        },
        [],
    );

    const reloadParticipants = useCallback(
        async (targetConversationId: string) => {
            if (!enabled || activeConversationIdRef.current !== targetConversationId) return;

            setParticipantsState((current) => ({
                conversationId: targetConversationId,
                participants: current.conversationId === targetConversationId ? current.participants : [],
                loading: true,
                error: null,
            }));

            try {
                const latestParticipants = await getConversationParticipants(targetConversationId);
                if (activeConversationIdRef.current !== targetConversationId) return;
                setParticipantsState({
                    conversationId: targetConversationId,
                    participants: latestParticipants,
                    loading: false,
                    error: null,
                });
            } catch (cause) {
                if (activeConversationIdRef.current !== targetConversationId) return;
                setParticipantsState((current) =>
                    current.conversationId === targetConversationId
                        ? {
                            ...current,
                            loading: false,
                            error:
                                cause instanceof Error
                                    ? cause.message
                                    : 'Could not refresh conversation participants.',
                        }
                        : current,
                );
                throw cause;
            }
        },
        [enabled],
    );

    return {
        participants,
        participantsLoading,
        participantsError,
        updateParticipantRole,
        removeConversationParticipant,
        reloadParticipants,
    };
}
