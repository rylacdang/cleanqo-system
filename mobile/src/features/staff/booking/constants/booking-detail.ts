import Feather from '@expo/vector-icons/Feather';
import { Booking, BookingStatus, BookingStatusHistory } from '@/types/booking';
import {
  formatFullDateTime as formatFullDateTimeUtil,
  formatRelativeTime as formatRelativeUtil,
} from '@/utils/date';

export { NEXT_TRANSITIONS } from '@/features/shared/booking';

/**
 * Deprecated wrapper kept for backward compat, prefer useFormatDate instead.
 */
export function formatFullDate(value: string | null | undefined): string {
  return formatFullDateTimeUtil(value, 'Not recorded');
}

/**
 * Deprecated wrapper kept for backward compat, prefer useFormatDate instead.
 */
export function formatRelativeTime(value: string | null | undefined): string {
  return formatRelativeUtil(value, '');
}

export function getActionLabel(
  action: string,
  entry?: BookingStatusHistory,
  booking?: Booking | null,
): string {
  switch (action) {
    case 'created':
      if (entry?.actor || !booking?.customer_id) {
        return 'Walk-in Created by Staff';
      }
      return 'Booking Received';
    case 'staff_created':
      return 'Walk-in Created by Staff';
    case 'staff_claimed':
      return 'Claimed by Staff';
    case 'admin_assignment':
      return 'Assigned by Manager';
    case 'status_updated':
      return 'Status Advanced';
    default:
      return action.replace(/_/g, ' ');
  }
}
