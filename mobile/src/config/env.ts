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

export const getServerBaseUrl = (): string => {
  return ENV.API_URL.replace(/\/api\/v1\/?$/, '');
};

export const resolveAttachmentUrl = (url?: string | null): string => {
  if (!url) return '';
  const trimmed = url.trim();
  const serverBase = getServerBaseUrl();

  // If already relative, prepend server base
  if (trimmed.startsWith('/')) {
    return `${serverBase}${trimmed}`;
  }

  // If pointing to localhost, 127.0.0.1, or Android emulator host 10.0.2.2
  if (
    trimmed.includes('localhost') ||
    trimmed.includes('127.0.0.1') ||
    trimmed.includes('10.0.2.2')
  ) {
    return trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?/, serverBase);
  }

  return trimmed;
};
