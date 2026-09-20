import { Platform } from 'react-native';

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

const resolveApiUrl = (url: string): string => {
  let resolved = url.trim();
  if (Platform.OS === 'android' && resolved.includes('localhost')) {
    resolved = resolved.replace('localhost', '10.0.2.2');
  }
  // Ensure trailing slash for robust relative URL resolution
  return resolved.endsWith('/') ? resolved : `${resolved}/`;
};

const extractHostname = (url: string): string => {
  try {
    const match = url.match(/^https?:\/\/([^:/]+)/i);
    return match ? match[1] : 'localhost';
  } catch {
    return 'localhost';
  }
};

const resolvedApiUrl = resolveApiUrl(rawApiUrl);

export const ENV = {
  API_URL: resolvedApiUrl,
  WS_HOST: extractHostname(resolvedApiUrl),
  WS_PORT: 8080,
  TIMEOUT_MS: 15000,
} as const;
