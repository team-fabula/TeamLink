import { request } from './client';
import type { Conversation, Message, MessagePage, Participant } from './types';

export function createPrivateConversation(userId: string) {
  return request<Conversation>('/Conversation/private', {
    method: 'POST',
    body: { userId },
  });
}

export function getConversations() {
  return request<Conversation[]>('/Conversation');
}

export function getMessageHistory(conversationId: string) {
  return request<MessagePage>(`/Conversation/${conversationId}/message?limit=50`);
}

export function sendMessage(conversationId: string, content: string) {
  return request<Message>(`/Conversation/${conversationId}/message`, {
    method: 'POST',
    body: { content },
  });
}

export function getConversationParticipants(conversationId: string) {
  return request<Participant[]>(`/Conversation/${conversationId}/participants`);
}
