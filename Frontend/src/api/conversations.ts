import { request } from './client';
import type { Conversation } from './types';

export function createPrivateConversation(userId: string) {
  return request<Conversation>('/Conversation/private', {
    method: 'POST',
    body: { userId },
  });
}

export function getConversations() {
  return request<Conversation[]>('/Conversation');
}
