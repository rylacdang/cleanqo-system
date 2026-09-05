import { useCallback } from 'react';
import { formatDateOnly, formatPickupDate, formatTimeOnly } from '@/utils/date';

/**
 * Custom React hook for locale-safe, memoized date/time formatting.
 */
export function useFormatDate() {
  const formatPickup = useCallback((dateString: string | null | undefined) => {
    return formatPickupDate(dateString);
  }, []);

  const formatDate = useCallback((dateString: string | null | undefined, fallback?: string) => {
    return formatDateOnly(dateString, fallback);
  }, []);

  const formatTime = useCallback((dateString: string | null | undefined, fallback?: string) => {
    return formatTimeOnly(dateString, fallback);
  }, []);

  return {
    formatPickup,
    formatDate,
    formatTime,
  };
}
