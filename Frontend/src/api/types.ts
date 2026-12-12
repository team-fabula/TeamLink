// Types mirror the backend's JSON (TeamLink.Api/Schema). Keep them in sync when the API changes.

export type SessionPlatform = 'WEB' | 'IOS' | 'ANDROID';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface TokenResponse {
  accessToken: string;
  // Only sent to mobile clients. On web the refresh token lives in an HttpOnly cookie.
  refreshToken: string | null;
  // Lifetime of the access token, in seconds.
  expiresIn: number;
  user: User | null;
}

export interface LoginRequest {
  email: string;
  password: string;
  platform: SessionPlatform;
  deviceInfo: string;
}

export interface RegisterRequest extends LoginRequest {
  firstName: string;
  lastName: string;
  confirmPassword: string;
}

export interface Conversation {
  id: string;
  name: string | null;
  lastMessage: { content: string | null } | null;
  unreadCount: number;
}

export interface Message {
  id: string;
  senderId: string | null;
  content: string | null;
  isDeleted: boolean;
  createdAt: string;
}

export interface MessagePage {
  items: Message[];
  nextBeforeCreatedAt: string | null;
  nextBeforeId: string | null;
}

export interface Participant {
  userId: string;
  firstName: string;
  lastName: string;
}

export interface PublicUser {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  bio: string | null;
}
