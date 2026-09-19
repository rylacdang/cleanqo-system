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
  const formatPickup = useCallback((value: DateValue, fallback?: string) => {
    return formatPickupDate(value, fallback);
  }, []);

  const formatDate = useCallback((value: DateValue, fallback?: string) => {
    return formatDateOnly(value, fallback);
  }, []);

  const formatTime = useCallback((value: DateValue, fallback?: string) => {
    return formatTimeOnly(value, fallback);
  }, []);

  const formatDateTime = useCallback((value: DateValue, fallback?: string) => {
    return formatFullDateTime(value, fallback);
  }, []);

  const formatRelative = useCallback((value: DateValue, fallback?: string) => {
    return formatRelativeTime(value, fallback);
  }, []);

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
