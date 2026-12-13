import { HubConnectionBuilder } from '@microsoft/signalr';

import { getAccessToken, refreshSession } from './client';
import { API_BASE_URL } from './config';

const CHAT_HUB_URL = `${API_BASE_URL}/api/ws/chat`;

export function createChatConnection() {
  return new HubConnectionBuilder()
    .withUrl(CHAT_HUB_URL, {
      accessTokenFactory: async () => {
        const token = getAccessToken();
        return token ?? (await refreshSession()).accessToken;
      },
    })
    .build();
}
