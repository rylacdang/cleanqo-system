import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { User } from '@/types/auth';

const TOKEN_KEY = 'cleanqo_auth_token';
const USER_KEY = 'cleanqo_auth_user';
const LANGUAGE_KEY = 'cleanqo_language_preferences';
const THEME_KEY = 'cleanqo_theme_preferences';
let userWrites: Promise<void> = Promise.resolve();
const customerGuideProgress = new Map<number, string>();
let guideWrites: Promise<void> = Promise.resolve();

function queueUserWrite(write: () => Promise<void>): Promise<void> {
  userWrites = userWrites.catch(() => undefined).then(write);

  return userWrites;
}

export const storage = {
  async getCustomerGuideProgress(userId: number): Promise<number | null> {
    await guideWrites;
    const key = `cleanqo_customer_guide_${userId}`;
    let value = customerGuideProgress.get(userId) ?? null;

    try {
      const saved =
        Platform.OS === 'web'
          ? typeof localStorage !== 'undefined'
            ? localStorage.getItem(key)
            : null
          : await SecureStore.getItemAsync(key);
      value = customerGuideProgress.get(userId) ?? saved;
    } catch {
      // A storage failure must not interrupt authentication or normal app use.
    }

    return value !== null && /^[0-8]$/.test(value) ? Number(value) : null;
  },

  async setCustomerGuideProgress(userId: number, step: number | 'done'): Promise<void> {
    const value = String(step);
    customerGuideProgress.set(userId, value);
    const key = `cleanqo_customer_guide_${userId}`;

    guideWrites = guideWrites.then(async () => {
      try {
        if (Platform.OS === 'web') {
          if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
        } else {
          await SecureStore.setItemAsync(key, value);
        }
      } catch {
        // Keep the current session's progress even when device storage is unavailable.
      }
    });

    await guideWrites;
  },

  async getThemePreferences(): Promise<string | null> {
    if (Platform.OS === 'web')
      return typeof localStorage !== 'undefined' ? localStorage.getItem(THEME_KEY) : null;

    return SecureStore.getItemAsync(THEME_KEY);
  },

  async setThemePreferences(value: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_KEY, value);

      return;
    }

    await SecureStore.setItemAsync(THEME_KEY, value);
  },
  async hasSeenReviewPrompt(userId: number, bookingId: number): Promise<boolean> {
    const key = `cleanqo_review_prompt_${userId}_${bookingId}`;

    if (Platform.OS === 'web') {
      return typeof localStorage !== 'undefined' && localStorage.getItem(key) === 'seen';
    }

    return (await SecureStore.getItemAsync(key)) === 'seen';
  },

  async markReviewPromptSeen(userId: number, bookingId: number): Promise<void> {
    const key = `cleanqo_review_prompt_${userId}_${bookingId}`;

    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, 'seen');

      return;
    }

    await SecureStore.setItemAsync(key, 'seen');
  },

  async getLanguagePreferences(): Promise<string | null> {
    if (Platform.OS === 'web') {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(LANGUAGE_KEY) : null;
    }

    return SecureStore.getItemAsync(LANGUAGE_KEY);
  },

  async setLanguagePreferences(value: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(LANGUAGE_KEY, value);

      return;
    }

    await SecureStore.setItemAsync(LANGUAGE_KEY, value);
  },
  async getToken(): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
      }

      return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async setToken(token: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') localStorage.setItem(TOKEN_KEY, token);

        return;
      }

      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } catch (error) {
      console.warn('Failed to save auth token to secure storage', error);
    }
  },

  async removeToken(): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(TOKEN_KEY);

        return;
      }

      await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch (error) {
      console.warn('Failed to remove auth token from secure storage', error);
    }
  },

  async getUser(): Promise<User | null> {
    try {
      let raw: string | null = null;

      if (Platform.OS === 'web') {
        raw = typeof localStorage !== 'undefined' ? localStorage.getItem(USER_KEY) : null;
      } else {
        raw = await SecureStore.getItemAsync(USER_KEY);
      }

      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },

  async setUser(user: User): Promise<void> {
    return queueUserWrite(async () => {
      try {
        const serialized = JSON.stringify(user);

        if (Platform.OS === 'web') {
          if (typeof localStorage !== 'undefined') localStorage.setItem(USER_KEY, serialized);

          return;
        }

        await SecureStore.setItemAsync(USER_KEY, serialized);
      } catch (error) {
        console.warn('Failed to save user data to secure storage', error);
      }
    });
  },

  async removeUser(): Promise<void> {
    return queueUserWrite(async () => {
      try {
        if (Platform.OS === 'web') {
          if (typeof localStorage !== 'undefined') localStorage.removeItem(USER_KEY);

          return;
        }

        await SecureStore.deleteItemAsync(USER_KEY);
      } catch (error) {
        console.warn('Failed to remove user data from secure storage', error);
      }
    });
  },

  async clearAll(): Promise<void> {
    await this.removeToken();
    await this.removeUser();
  },
};
