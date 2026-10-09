export type ThemePreference = 'system' | 'light' | 'dark';

export type ResolvedTheme = 'light' | 'dark';

export function isTheme(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function resolveTheme(
  preference: ThemePreference,
  device: string | null | undefined,
): ResolvedTheme {
  return preference === 'system' ? (device === 'dark' ? 'dark' : 'light') : preference;
}

export function parseThemePreferences(raw: string | null): Record<string, ThemePreference> {
  try {
    const parsed: unknown = JSON.parse(raw ?? '{}');

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).filter(([id, theme]) => /^\d+$/.test(id) && isTheme(theme)),
    );
  } catch {
    return {};
  }
}
