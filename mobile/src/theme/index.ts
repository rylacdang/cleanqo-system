import { useThemeStore } from '@/store/use-theme-store';
import { palettes, resolveColor, resolveStyle } from './palette';
import type { ColorRole } from './palette';

export function useTheme() {
  const resolved = useThemeStore((state) => state.resolved);

  return { resolved, isDark: resolved === 'dark', colors: palettes[resolved] };
}

/** Used at render time for existing inline colors and shared StyleSheet entries. */
export function themeColor<T>(value: T, role: ColorRole = 'text'): T {
  return resolveColor(value, role, useThemeStore.getState().resolved) as T;
}

export function themeStyle<T>(style: T): T {
  return resolveStyle(style, useThemeStore.getState().resolved);
}

export function themeKeyboardAppearance() {
  return useThemeStore.getState().resolved;
}

export function themeBarStyle<T>(style: T): T {
  if (useThemeStore.getState().resolved !== 'dark') return style;

  return (style === 'dark-content' ? 'light-content' : style === 'dark' ? 'light' : style) as T;
}
