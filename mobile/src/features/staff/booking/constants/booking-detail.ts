import { t } from '@/localization';
import { Booking, BookingStatusHistory } from '@/types/booking';
import {
  formatFullDateTime as formatFullDateTimeUtil,
  formatRelativeTime as formatRelativeUtil,
} from '@/utils/date';

export { NEXT_TRANSITIONS } from '@/features/shared/booking';

/**
 * Deprecated wrapper kept for backward compat, prefer useFormatDate instead.
 */
export function formatFullDate(value: string | null | undefined): string {
  return formatFullDateTimeUtil(value, t('Not recorded'));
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
      if (entry?.actor?.id === booking?.assigned_staff_id || !booking?.customer_id) {
        return t('Walk-in Created by Staff');
      }
      return t('Booking Received');
    case 'staff_created':
      return t('Walk-in Created by Staff');
    case 'intake_confirmed':
      return t('Laundry received');
    case 'intake_corrected':
      return t('Intake corrected');
    case 'staff_claimed':
      return t('Claimed by Staff');
    case 'admin_assignment':
      return t('Assigned by Manager');
    case 'status_updated':
      return t('Status Advanced');
    default:
      return action.replace(/_/g, ' ');
  }
}
