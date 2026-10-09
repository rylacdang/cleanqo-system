import { create } from 'zustand';
import type { ResolvedTheme, ThemePreference } from '@/theme/preferences';

interface ThemeState {
  preference: ThemePreference;
  resolved: ResolvedTheme;

  pending: Record<string, ThemePreference>;
  activeUserId: number | null;
  revision: number;

  hydrated: boolean;
  saving: boolean;

  syncError: boolean;
  storageError: boolean;
}

export const useThemeStore = create<ThemeState>(() => ({
  preference: 'system',
  resolved: 'light',

  pending: {},
  activeUserId: null,
  revision: 0,

  hydrated: false,
  saving: false,

  syncError: false,
  storageError: false,
}));
