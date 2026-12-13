import { HubConnectionBuilder } from '@microsoft/signalr';

import { getValidAccessToken } from './client';
import { API_BASE_URL } from './config';

const CHAT_HUB_URL = `${API_BASE_URL}/api/ws/chat`;

export function createChatConnection() {
  return new HubConnectionBuilder()
    .withUrl(CHAT_HUB_URL, {
      accessTokenFactory: async () => {
        return getValidAccessToken();
      },
    })
    .withAutomaticReconnect({
      nextRetryDelayInMilliseconds: ({ previousRetryCount }) =>
        Math.min(1000 * 2 ** previousRetryCount, 30_000),
    })
    .build();
}
