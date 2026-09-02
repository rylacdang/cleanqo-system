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

export const ENV = {
  API_URL: resolveApiUrl(rawApiUrl),
  TIMEOUT_MS: 15000,
} as const;
