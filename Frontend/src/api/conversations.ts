import { request } from './client';
import type {
  Conversation,
  Message,
  MessagePage,
  Participant,
  ParticipantRole,
  ReactionType,
  ShortMessage,
} from './types';

export function createPrivateConversation(userId: string) {
  return request<Conversation>('/Conversation/private', {
    method: 'POST',
    body: { userId },
  });
}

export function getConversations() {
  return request<Conversation[]>('/Conversation');
}

export function markConversationRead(conversationId: string, messageId: string) {
  return request<void>(`/Conversation/${conversationId}/read`, {
    method: 'PUT',
    body: { messageId },
  });
}

// Where the next (older) page of messages starts. Both values come from the previous page.
export interface HistoryCursor {
  before: string;
  beforeId: string;
}

export function getMessageHistory(conversationId: string, cursor?: HistoryCursor) {
  const older = cursor
    ? `&before=${encodeURIComponent(cursor.before)}&beforeId=${encodeURIComponent(cursor.beforeId)}`
    : '';
  return request<MessagePage>(`/Conversation/${conversationId}/message?limit=50${older}`);
}

export function sendMessage(conversationId: string, content: string) {
  return request<Message>(`/Conversation/${conversationId}/message`, {
    method: 'POST',
    body: { content },
  });
}

export function editMessage(conversationId: string, messageId: string, content: string) {
  return request<Message>(`/Conversation/${conversationId}/message/${messageId}`, {
    method: 'PATCH',
    body: { content },
  });
}

export function getConversationParticipants(conversationId: string) {
  return request<Participant[]>(`/Conversation/${conversationId}/participants`);
}

export function createGroupConversation(name: string, participantIds: string[]) {
  return request<Conversation>('/Conversation/group', {
    method: 'POST',
    body: { name, participantIds },
  });
}

// Returns the ids that were added. An empty list means nobody new was added.
export function addParticipants(conversationId: string, participantIds: string[]) {
  return request<string[]>(`/Conversation/${conversationId}/participants`, {
    method: 'POST',
    body: { participantIds },
  });
}

export function removeParticipant(conversationId: string, userId: string) {
  return request<void>(`/Conversation/${conversationId}/participants/${userId}`, {
    method: 'DELETE',
  });
}

export function setParticipantRole(conversationId: string, userId: string, role: ParticipantRole) {
  return request<void>(`/Conversation/${conversationId}/participants/${userId}/role`, {
    method: 'PUT',
    body: { role },
  });
}

export function leaveConversation(conversationId: string) {
  return request<void>(`/Conversation/${conversationId}/leave`, { method: 'POST' });
}

export function searchMessages(conversationId: string, query: string) {
  return request<ShortMessage[]>(
    `/Conversation/${conversationId}/message/search?q=${encodeURIComponent(query)}`,
  );
}

export function getPinnedMessages(conversationId: string) {
  return request<ShortMessage[]>(`/Conversation/${conversationId}/message/pinned`);
}

export function editMessage(conversationId: string, messageId: string, content: string) {
  return request<Message>(`/Conversation/${conversationId}/message/${messageId}`, {
    method: 'PATCH',
    body: { content },
  });
}

export function deleteMessage(conversationId: string, messageId: string) {
  return request<void>(`/Conversation/${conversationId}/message/${messageId}`, {
    method: 'DELETE',
  });
}

export function setMessageReaction(
  conversationId: string,
  messageId: string,
  reactionType: ReactionType,
) {
  return request<Message>(`/Conversation/${conversationId}/message/${messageId}/reaction`, {
    method: 'PUT',
    body: { reactionType },
  });
}

export function removeMessageReaction(conversationId: string, messageId: string) {
  return request<Message>(`/Conversation/${conversationId}/message/${messageId}/reaction`, {
    method: 'DELETE',
  });
}

export function pinMessage(conversationId: string, messageId: string) {
  return request<Message>(`/Conversation/${conversationId}/message/${messageId}/pin`, {
    method: 'PUT',
  });
}

export function unpinMessage(conversationId: string, messageId: string) {
  return request<Message>(`/Conversation/${conversationId}/message/${messageId}/pin`, {
    method: 'DELETE',
  });
}
