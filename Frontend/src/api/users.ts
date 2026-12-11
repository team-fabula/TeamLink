import { request } from './client';
import type { PublicUser } from './types';

export function searchUsers(query: string) {
  return request<PublicUser[]>(`/User?q=${encodeURIComponent(query)}`);
}
