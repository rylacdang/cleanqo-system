import type { ResolvedTheme } from './preferences';

export const palettes = {
  light: {
    background: '#F8FAFC',
    surface: '#FFFFFF',
    muted: '#F1F5F9',

    text: '#0F172A',
    secondary: '#64748B',
    border: '#E2E8F0',

    input: '#F8FAFC',
    icon: '#64748B',
    overlay: 'rgba(15, 23, 42, 0.45)',

    status: {
      info: '#F0F9FF',
      success: '#ECFDF5',
      warning: '#FFFBEB',
      error: '#FFF1F2',
    },
  },
  dark: {
    background: '#020617',
    surface: '#0F172A',
    muted: '#1E293B',

    text: '#F1F5F9',
    secondary: '#94A3B8',
    border: '#334155',

    input: '#020617',
    icon: '#94A3B8',
    overlay: 'rgba(0, 0, 0, 0.65)',

    status: {
      info: '#082F49',
      success: '#022C22',
      warning: '#451A03',
      error: '#4C0519',
    },
  },
} as const;

export type ColorRole = 'background' | 'text' | 'border';

const surfaces: Record<string, string> = {
  '#f4f6f9': '#020617',
  '#f3f7fa': '#0F172A',
  '#e7eef2': '#334155',
  '#e0f7fc': '#083344',
  '#f1ecff': '#2E1065',
  '#fff4d6': '#451A03',
  '#bae6fd': '#075985',
  '#a7f3d0': '#065F46',
  '#fde68a': '#92400E',
  '#ddd6fe': '#5B21B6',
  '#c7d2fe': '#3730A3',
  '#fecdd3': '#9F1239',
  '#e4d9ff': '#4C1D95',

  '#ffffff': '#0F172A',
  white: '#0F172A',
  '#fff': '#0F172A',
  '#f8fafc': '#020617',
  '#f1f5f9': '#1E293B',
  '#e2e8f0': '#334155',
  '#cbd5e1': '#475569',
  '#f9fafb': '#020617',
  '#f3f4f6': '#1E293B',
  '#e5e7eb': '#334155',

  '#eff6ff': '#172554',
  '#dbeafe': '#1E3A8A',
  '#f0f9ff': '#082F49',
  '#e0f2fe': '#0C4A6E',
  '#ecfeff': '#083344',
  '#cffafe': '#164E63',

  '#ecfdf5': '#022C22',
  '#d1fae5': '#064E3B',
  '#f0fdf4': '#052E16',
  '#dcfce7': '#14532D',

  '#fffbeb': '#451A03',
  '#fef3c7': '#78350F',
  '#fff7ed': '#431407',
  '#ffedd5': '#7C2D12',

  '#fff1f2': '#4C0519',
  '#ffe4e6': '#881337',
  '#fef2f2': '#450A0A',
  '#fee2e2': '#7F1D1D',

  '#f5f3ff': '#2E1065',
  '#ede9fe': '#4C1D95',
  '#eef2ff': '#1E1B4B',
  '#e0e7ff': '#312E81',
  '#faf5ff': '#3B0764',
  '#f3e8ff': '#581C87',
  '#ddf8ee': '#064E3B',
  '#f3eeff': '#2E1065',
};

const foregrounds: Record<string, string> = {
  '#253747': '#F1F5F9',
  '#52616d': '#94A3B8',
  '#bacbd7': '#94A3B8',
  '#0284a8': '#22D3EE',
  '#0f766e': '#2DD4BF',
  '#7352c7': '#C4B5FD',
  '#d97706': '#FBBF24',

  '#020617': '#F8FAFC',
  '#0f172a': '#F1F5F9',
  '#1e293b': '#E2E8F0',
  '#334155': '#CBD5E1',
  '#475569': '#CBD5E1',
  '#64748b': '#94A3B8',
  '#94a3b8': '#94A3B8',
  '#111827': '#F1F5F9',
  '#1f2937': '#E2E8F0',
  '#374151': '#CBD5E1',
  '#4b5563': '#CBD5E1',
  '#6b7280': '#94A3B8',
  '#000000': '#F8FAFC',
  '#000': '#F8FAFC',
  black: '#F8FAFC',

  '#0369a1': '#38BDF8',
  '#075985': '#7DD3FC',
  '#0284c7': '#38BDF8',
  '#1d4ed8': '#60A5FA',
  '#1e40af': '#93C5FD',

  '#047857': '#34D399',
  '#065f46': '#6EE7B7',
  '#15803d': '#4ADE80',
  '#166534': '#86EFAC',

  '#b45309': '#FBBF24',
  '#92400e': '#FCD34D',
  '#c2410c': '#FB923C',

  '#be123c': '#FB7185',
  '#9f1239': '#FDA4AF',
  '#b91c1c': '#F87171',

  '#6d28d9': '#A78BFA',
  '#7c3aed': '#A78BFA',
  '#4338ca': '#A5B4FC',
};

/** Translate UI surfaces and foregrounds; preserve brand fills and white-on-brand text. */
export function resolveColor(value: unknown, role: ColorRole, theme: ResolvedTheme): unknown {
  if (theme !== 'dark' || typeof value !== 'string') return value;

  const key = value.toLowerCase();

  if (role === 'text') return foregrounds[key] ?? value;

  if (role === 'border') {
    if (['#ffffff', '#fff', '#f8fafc', '#f1f5f9', '#f9fafb', '#f3f4f6'].includes(key))
      return '#1E293B';

    if (['#e2e8f0', '#cbd5e1', '#e5e7eb'].includes(key)) return '#334155';
  }

  return surfaces[key] ?? value;
}

/** Adapt only style color properties, leaving dimensions and animation objects intact. */
export function resolveStyle<T>(style: T, theme: ResolvedTheme): T {
  if (theme === 'light' || !style || typeof style !== 'object') return style;

  if (Array.isArray(style)) return style.map((item) => resolveStyle(item, theme)) as T;

  if (
    !Object.keys(style).some(
      (key) =>
        key === 'backgroundColor' ||
        key === 'color' ||
        key === 'tintColor' ||
        key === 'textDecorationColor' ||
        /^border.*Color$/.test(key),
    )
  )
    return style;

  const result = { ...style } as Record<string, unknown>;

  for (const key of Object.keys(result)) {
    if (key === 'backgroundColor') result[key] = resolveColor(result[key], 'background', theme);
    else if (key === 'color' || key === 'tintColor' || key === 'textDecorationColor')
      result[key] = resolveColor(result[key], 'text', theme);
    else if (/^border.*Color$/.test(key)) result[key] = resolveColor(result[key], 'border', theme);
  }

  return result as T;
}
