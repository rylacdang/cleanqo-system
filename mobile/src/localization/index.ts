import { useCallback } from 'react';
import { getLocale, useLanguageStore } from '@/store/use-language-store';
import { translate, translateKnownText, translateSystemError } from './translate';
import type { TranslationKey, TranslationParams } from './translate';

export type { Language } from './preferences';
export type { TranslationKey, TranslationParams } from './translate';

/** For utilities and lazy constant getters; components use useTranslation. */
export function t(key: TranslationKey, params?: TranslationParams): string {
  return translate(useLanguageStore.getState().language, key, params);
}

export function localizeSystemText(text: string): string {
  return translateKnownText(useLanguageStore.getState().language, text);
}

export function localizeSystemError(text: string): string {
  return translateSystemError(useLanguageStore.getState().language, text);
}

export function useTranslation() {
  const language = useLanguageStore((state) => state.language);

  const translateKey = useCallback(
    (key: TranslationKey, params?: TranslationParams) => translate(language, key, params),
    [language],
  );

  return { t: translateKey, language, locale: getLocale(language) };
}
