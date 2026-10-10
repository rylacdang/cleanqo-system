import { getLocale } from '@/store/use-language-store';
import { useTranslation } from '@/localization';
import { useCallback } from 'react';
import {
  formatDateOnly,
  formatFullDateTime,
  formatPickupDate,
  formatRelativeTime,
  formatTimeOnly,
} from '@/utils/date';
import type { DateValue } from '@/utils/date';

/**
 * Custom React hook for locale-safe, memoized date and time formatting.
 */
export function useFormatDate() {
  const { language } = useTranslation();

  const formatPickup = useCallback(
    (value: DateValue, fallback?: string) => {
      return formatPickupDate(value, fallback, getLocale(language));
    },
    [language],
  );

  const formatDate = useCallback(
    (value: DateValue, fallback?: string) => {
      return formatDateOnly(value, fallback, getLocale(language));
    },
    [language],
  );

  const formatTime = useCallback(
    (value: DateValue, fallback?: string) => {
      return formatTimeOnly(value, fallback, getLocale(language));
    },
    [language],
  );

  const formatDateTime = useCallback(
    (value: DateValue, fallback?: string) => {
      return formatFullDateTime(value, fallback, getLocale(language));
    },
    [language],
  );

  const formatRelative = useCallback(
    (value: DateValue, fallback?: string) => {
      return formatRelativeTime(value, fallback, getLocale(language));
    },
    [language],
  );

  return {
    formatPickup,
    formatDate,
    formatTime,
    formatDateTime,
    // Deprecated alias kept for already-imported call sites.
    formatFullDate: formatDateTime,
    formatRelative,
  };
}
