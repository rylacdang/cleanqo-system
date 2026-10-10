import { getLocale } from '@/store/use-language-store';
import { t } from '@/localization';
/**
 * Date and time formatting utilities for CleanQo mobile app.
 */

export type DateValue = string | Date | number | null | undefined;

function toDate(value: DateValue): Date | null {
  if (value === null || value === undefined || value === '') return null;

  const parsed = value instanceof Date ? value : new Date(value);

  if (isNaN(parsed.getTime())) return null;

  return parsed;
}

/**
 * Format a timestamp into readable month, day, and time (e.g. "Sep 5, 2:30 PM").
 */
export function formatPickupDate(
  value: DateValue,
  fallback = t('No pickup time set'),
  locale = getLocale(),
): string {
  const parsed = toDate(value);

  if (!parsed) {
    // Preserve legacy behavior for non-empty invalid values.
    const hasValue = value !== null && value !== undefined && value !== '';

    if (hasValue && fallback === t('No pickup time set')) return t('Invalid date');

    return fallback;
  }

  return parsed.toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Format a timestamp into standard short date (e.g. "Sep 5, 2026").
 */
export function formatDateOnly(value: DateValue, fallback = 'N/A', locale = getLocale()): string {
  const parsed = toDate(value);

  if (!parsed) return fallback;

  return parsed.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format a timestamp into time only (e.g. "2:30 PM").
 */
export function formatTimeOnly(value: DateValue, fallback = '--:--', locale = getLocale()): string {
  const parsed = toDate(value);

  if (!parsed) return fallback;

  return parsed.toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Format a timestamp into full date and time (e.g. "Sep 5, 2026, 2:30 PM").
 */
export function formatFullDateTime(
  value: DateValue,
  fallback = t('Not recorded'),
  locale = getLocale(),
): string {
  const parsed = toDate(value);

  if (!parsed) return fallback;

  return parsed.toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format a timestamp into time only for timeline display (e.g. "2:30 PM").
 */
export function formatRelativeTime(value: DateValue, fallback = '', locale = getLocale()): string {
  const parsed = toDate(value);

  if (!parsed) return fallback;

  return parsed.toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
