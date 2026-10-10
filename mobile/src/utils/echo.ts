import Echo from 'laravel-echo';
import Pusher, { ChannelAuthorizationCallback } from 'pusher-js';
import { ENV } from '@/config/env';
import { storage } from '@/utils/storage';

// Safe resolution of Pusher constructor for React Native Metro bundling
const PusherClient: any =
  (Pusher as any)?.Pusher ||
  (typeof Pusher === 'function' ? Pusher : (Pusher as any)?.default) ||
  Pusher;

// Enable Pusher logging in dev if needed
if (__DEV__ && PusherClient) {
  PusherClient.logToConsole = false;
}

let echoInstance: Echo<'reverb'> | null = null;

/**
 * Get or initialize the Laravel Echo WebSocket client for React Native / Expo.
 * Automatically resolves the WebSocket host and auth URL from EXPO_PUBLIC_API_URL.
 */
export async function getEcho(): Promise<Echo<'reverb'>> {
  if (echoInstance) {
    return echoInstance;
  }

  const host = process.env.EXPO_PUBLIC_REVERB_HOST || ENV.WS_HOST;
  const port = Number(process.env.EXPO_PUBLIC_REVERB_PORT || ENV.WS_PORT);
  const key = process.env.EXPO_PUBLIC_REVERB_APP_KEY || 'i9dupoxnotyhj8xff7dz';
  const scheme = process.env.EXPO_PUBLIC_REVERB_SCHEME || 'http';
  const forceTLS = scheme === 'https';

  const authUrl = `${ENV.API_URL.replace(/\/v1\/?$/, '')}/broadcasting/auth`;

  (globalThis as any).Pusher = PusherClient;

  if (typeof window !== 'undefined') {
    (window as any).Pusher = PusherClient;
  }

  echoInstance = new Echo({
    broadcaster: 'reverb',
    Pusher: PusherClient,
    key,
    wsHost: host,
    wsPort: port,
    wssPort: port,
    forceTLS,
    enabledTransports: ['ws', 'wss'],
    authorizer: (channel: { name: string }) => ({
      authorize: (socketId: string, callback: ChannelAuthorizationCallback) => {
        void (async () => {
          try {
            const token = await storage.getToken();
            const response = await fetch(authUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                Authorization: token ? `Bearer ${token}` : '',
              },
              body: JSON.stringify({
                socket_id: socketId,
                channel_name: channel.name,
              }),
            });

            if (!response.ok) {
              throw new Error(`Broadcasting auth failed with status ${response.status}`);
            }

            const data = await response.json();

            callback(null, data);
          } catch (err) {
            callback(err instanceof Error ? err : new Error(String(err)), null);
          }
        })();
      },
    }),
  });

  return echoInstance;
}

/**
 * Disconnect the current Echo instance on logout or unmount.
 */
export function disconnectEcho(): void {
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
}
