import { tagalog } from './tagalog';
import type { Language } from './preferences';

export type TranslationKey = keyof typeof tagalog;
export type TranslationParams = Record<string, string | number>;

export const english = Object.fromEntries(Object.keys(tagalog).map((key) => [key, key])) as Record<
  TranslationKey,
  string
>;

export function translate(
  language: Language,
  key: TranslationKey,
  params: TranslationParams = {},
): string {
  const template = (language === 'tl' ? tagalog[key] : english[key]) ?? english[key] ?? key;

  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    params[name] === undefined ? match : String(params[name]),
  );
}

/** Only exact, known system copy is mapped; unknown server details are retained. */
export function translateKnownText(language: Language, text: string): string {
  return Object.prototype.hasOwnProperty.call(english, text)
    ? translate(language, text as TranslationKey)
    : text;
}

/** Re-render an already displayed system error after changing the language. */
export function translateSystemError(language: Language, text: string): string {
  if (Object.prototype.hasOwnProperty.call(english, text)) {
    return translate(language, text as TranslationKey);
  }

  const stockError = /^Insufficient stock for (.+)\. Available: (\d+)$/.exec(text);

  if (stockError)
    return translate(language, 'Insufficient stock for {value1}. Available: {value2}', {
      value1: stockError[1],
      value2: stockError[2],
    });

  const entry = Object.entries(tagalog).find(([, value]) => value === text);

  return entry ? translate(language, entry[0] as TranslationKey) : text;
}
