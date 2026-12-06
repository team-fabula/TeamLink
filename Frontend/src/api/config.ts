import { Platform } from 'react-native';

import type { SessionPlatform } from './types';

//  matches the Docker setup (port 8080).
const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

export const API_URL = `${baseUrl.replace(/\/+$/, '')}/api/v1`;

export const PLATFORM: SessionPlatform =
  Platform.OS === 'ios' ? 'IOS' : Platform.OS === 'android' ? 'ANDROID' : 'WEB';

// The backend stores this per session (max 256 characters) so users can recognise their devices.
export function getDeviceInfo(): string {
  const info =
    Platform.OS === 'web' && typeof navigator !== 'undefined'
      ? navigator.userAgent
      : `${Platform.OS} ${Platform.Version}`;
  return info.slice(0, 256);
}
