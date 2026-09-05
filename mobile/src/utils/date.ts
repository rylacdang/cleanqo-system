/**
 * Date and time formatting utilities for CleanQo mobile app.
 */

/**
 * Format a timestamp into readable month, day, and time (e.g. "Sep 5, 2:30 PM").
 */
export function formatPickupDate(value: string | null | undefined): string {
  if (!value) return 'No pickup time set';
  const parsed = new Date(value);
  if (isNaN(parsed.getTime())) return 'Invalid date';

  return parsed.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Format a timestamp into standard short date (e.g. "Sep 5, 2026").
 */
export function formatDateOnly(value: string | null | undefined, fallback = 'N/A'): string {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (isNaN(parsed.getTime())) return fallback;

  return parsed.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format a timestamp into time only (e.g. "2:30 PM").
 */
export function formatTimeOnly(value: string | null | undefined, fallback = '--:--'): string {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (isNaN(parsed.getTime())) return fallback;

  return parsed.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}
