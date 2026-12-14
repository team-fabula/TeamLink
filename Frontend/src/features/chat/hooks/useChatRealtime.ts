import { HubConnectionState } from '@microsoft/signalr';
import { useCallback, useEffect, useRef } from 'react';

import { createChatConnection } from '@/api/realtime';
import type { ChatRealtimeEvent } from '@/features/chat/realtime-events';

type EventHandler = (event: ChatRealtimeEvent) => void | Promise<void>;
type ReconnectedHandler = () => void | Promise<void>;
const TYPING_THROTTLE_MS = 2000;

export function useChatRealtime(
    enabled: boolean,
    onEvent: EventHandler,
    onReconnected: ReconnectedHandler,
) {
    const onEventRef = useRef(onEvent);
    const onReconnectedRef = useRef(onReconnected);
    const connectionRef = useRef<ReturnType<typeof createChatConnection> | null>(null);
    const lastTypingSentAtRef = useRef(new Map<string, number>());

    const sendTyping = useCallback((conversationId: string) => {
        const connection = connectionRef.current;
        if (!connection || connection.state !== HubConnectionState.Connected) return;

        const now = Date.now();
        const lastSentAt = lastTypingSentAtRef.current.get(conversationId) ?? 0;
        if (now - lastSentAt < TYPING_THROTTLE_MS) return;

        lastTypingSentAtRef.current.set(conversationId, now);
        void connection.invoke('Typing', conversationId).catch((cause: unknown) => {
            if (lastTypingSentAtRef.current.get(conversationId) === now) {
                lastTypingSentAtRef.current.delete(conversationId);
            }
            console.error('Could not send typing indicator.', cause);
        });
    }, []);

    // Keep the connection alive when consumers recreate callbacks between renders.
    useEffect(() => {
        onEventRef.current = onEvent;
        onReconnectedRef.current = onReconnected;
    }, [onEvent, onReconnected]);

    useEffect(() => {
        if (!enabled) return;

        const lastTypingSentAt = lastTypingSentAtRef.current;
        let active = true;
        const connection = createChatConnection();
        connectionRef.current = connection;
        const handleEvent = (event: ChatRealtimeEvent) => {
            Promise.resolve(onEventRef.current(event)).catch((cause: unknown) => {
                if (active) console.error(`Could not handle realtime event "${event.type}".`, cause);
            });
        };

        connection.on('ReceiveEvent', handleEvent);
        connection.onreconnected(() => {
            if (!active) return;
            Promise.resolve(onReconnectedRef.current()).catch((cause: unknown) => {
                if (active) console.error('Could not refresh chat data after reconnect.', cause);
            });
        });
        connection.start().catch((cause: unknown) => {
            if (active) console.error('Could not connect to chat updates.', cause);
        });

        return () => {
            // Ignore late callbacks and release this tab's SignalR connection.
            active = false;
            if (connectionRef.current === connection) connectionRef.current = null;
            lastTypingSentAt.clear();
            connection.off('ReceiveEvent', handleEvent);
            void connection.stop();
        };
    }, [enabled]);

    return sendTyping;
}
