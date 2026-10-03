import { create } from 'zustand';
import type { Language, LanguagePreferences } from '@/localization/preferences';

interface LanguageState extends LanguagePreferences {
  hydrated: boolean;
  revision: number;
  activeUserId: number | null;
  saving: boolean;
  syncError: boolean;
  storageError: boolean;
}

export const useLanguageStore = create<LanguageState>(() => ({
  language: 'en',
  welcomeLanguage: null,
  pending: {},
  hydrated: false,
  revision: 0,
  activeUserId: null,
  saving: false,
  syncError: false,
  storageError: false,
}));

export function getLocale(language: Language = useLanguageStore.getState().language): string {
  return language === 'tl' ? 'fil-PH' : 'en-PH';
}
