import type { ConversationType, Message, ParticipantRole, ReactionType } from '@/api/types';

type EventEnvelope<TType extends string, TPayload> = {
    type: TType;
    conversationId: string | null;
    payload: TPayload;
};

export type ChatRealtimeEvent =
    | EventEnvelope<'MessageSent', { message: Message }>
    | EventEnvelope<'Typing', { userId: string }>
    | EventEnvelope<'MessageEdited', { messageId: string; content: string; editedAt: string }>
    | EventEnvelope<'MessageDeleted', { messageId: string }>
    | EventEnvelope<
          'ReactionChanged',
          { userId: string; messageId: string; reaction: ReactionType | null }
      >
    | EventEnvelope<'PinChanged', { userId: string; messageId: string; isPinned: boolean }>
    | EventEnvelope<
          'ParticipantRoleChanged',
          { actorId: string; participantId: string; newRole: ParticipantRole }
      >
    | EventEnvelope<'ParticipantAdded', { actorId: string; participantId: string }>
    | EventEnvelope<'ParticipantLeft', { actorId: string; participantId: string }>
    | EventEnvelope<'ParticipantRemoved', { actorId: string; participantId: string }>
    | EventEnvelope<'MessagesRead', { userId: string; lastReadMessageId: string; readAt: string }>
    | EventEnvelope<
          'ConversationCreated',
          { type: ConversationType; name: string | null; participantIds: string[] }
      >;
