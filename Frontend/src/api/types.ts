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

export type ConversationType = 'PRIVATE' | 'GROUP';

// Role of a participant inside one conversation. Only admins can manage a group.
export type ParticipantRole = 'MEMBER' | 'ADMIN';

export interface Conversation {
  id: string;
  type: ConversationType;
  name: string | null;
  role: ParticipantRole; // the signed in user's role in this conversation
  lastMessage: { content: string | null } | null;
  unreadCount: number;
}

export type ReactionType = 'LIKE' | 'LOVE' | 'LAUGH' | 'SAD' | 'THUMBS_UP';

export interface MessageReaction {
  userId: string | null;
  reactionType: ReactionType;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string | null;
  type: 'TEXT' | 'FILE' | 'SYSTEM';
  content: string | null;
  isDeleted: boolean;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  isPinned: boolean;
  reactions: MessageReaction[];
}

export interface ShortMessage {
  id: string;
  conversationId: string;
  senderId: string | null;
  type: 'TEXT' | 'FILE' | 'SYSTEM';
  content: string | null;
  createdAt: string;
  editedAt: string | null;
  isPinned: boolean;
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
  avatarUrl: string | null;
  role: ParticipantRole;
  joinedAt: string;
}

// What GET /User/me and PATCH /User/me return: the signed-in user's own profile.
export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
}

// Fields that can be changed. Leave one out to keep it as it is.
export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  bio?: string;
}

export interface PublicUser {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  bio: string | null;
}
