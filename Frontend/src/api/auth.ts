import { refreshSession, request, setAccessToken } from './client';
import { getDeviceInfo, PLATFORM } from './config';
import type { RegisterRequest, TokenResponse } from './types';

// What the register form collects. Platform and device info are added here.
export type RegisterInput = Omit<RegisterRequest, 'platform' | 'deviceInfo'>;

// Keeps the new access token for later requests and passes the response on to the caller.
function startSession(tokens: TokenResponse) {
  setAccessToken(tokens.accessToken, tokens.expiresIn);
  return tokens;
}

export async function login(email: string, password: string) {
  const tokens = await request<TokenResponse>('/auth/login', {
    method: 'POST',
    body: { email, password, platform: PLATFORM, deviceInfo: getDeviceInfo() },
  });
  return startSession(tokens);
}

export async function register(input: RegisterInput) {
  const tokens = await request<TokenResponse>('/auth/register', {
    method: 'POST',
    body: { ...input, platform: PLATFORM, deviceInfo: getDeviceInfo() },
  });
  return startSession(tokens);
}

// Call once when the app starts. Returns the user if the refresh cookie is still valid,
// or null if the visitor has to log in. (The access token is lost on every page reload.)
export async function restoreSession() {
  try {
    const tokens = await refreshSession();
    return tokens.user;
  } catch {
    return null;
  }
}

export async function logout() {
  try {
    await request<void>('/auth/logout', { method: 'POST' });
  } finally {
    // Forget the token even if the server call failed, so the user is logged out locally.
    setAccessToken(null);
  }
}
