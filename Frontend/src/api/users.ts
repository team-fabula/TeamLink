import { request } from './client';
import type { PublicUser, UpdateProfileRequest, User, UserProfile } from './types';

export function searchUsers(query: string) {
  return request<PublicUser[]>(`/User?q=${encodeURIComponent(query)}`);
}

export function getCurrentUser() {
  return request<User>('/User/me');
}

export function getProfile() {
  return request<UserProfile>('/User/me');
}

export function updateProfile(changes: UpdateProfileRequest) {
  return request<UserProfile>('/User/me', { method: 'PATCH', body: changes });
}

export function getPublicUser(userId: string) {
    return request<PublicUser>(`/User/${encodeURIComponent(userId)}`);
}