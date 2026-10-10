export type Language = 'en' | 'tl';

export interface LanguagePreferences {
  language: Language;
  welcomeLanguage: Language | null;
  pending: Record<string, Language>;
}

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'tl';
}

export function parsePreferences(raw: string | null): LanguagePreferences {
  const defaults: LanguagePreferences = { language: 'en', welcomeLanguage: null, pending: {} };

  try {
    const data = JSON.parse(raw ?? 'null');

    if (!data || typeof data !== 'object') return defaults;

    const pending: Record<string, Language> = {};

    for (const [id, language] of Object.entries(data.pending ?? {})) {
      if (/^\d+$/.test(id) && isLanguage(language)) pending[id] = language;
    }

    return {
      language: isLanguage(data.language) ? data.language : 'en',
      welcomeLanguage: isLanguage(data.welcomeLanguage) ? data.welcomeLanguage : null,
      pending,
    };
  } catch {
    return defaults;
  }
}

export function resolveLanguage(
  preferences: LanguagePreferences,
  user: { id: number; preferred_language?: Language },
): Language {
  return (
    preferences.welcomeLanguage ??
    preferences.pending[String(user.id)] ??
    (isLanguage(user.preferred_language) ? user.preferred_language : 'en')
  );
}
