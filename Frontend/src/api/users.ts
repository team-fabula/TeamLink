import { request } from './client';
import type { PublicUser, User } from './types';

export function searchUsers(query: string) {
  return request<PublicUser[]>(`/User?q=${encodeURIComponent(query)}`);
}

export function getCurrentUser() {
  return request<User>('/User/me');
}
