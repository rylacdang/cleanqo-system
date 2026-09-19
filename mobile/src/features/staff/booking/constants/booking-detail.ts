import Feather from '@expo/vector-icons/Feather';
import { Booking, BookingStatus, BookingStatusHistory } from '@/types/booking';
import {
  formatFullDateTime as formatFullDateTimeUtil,
  formatRelativeTime as formatRelativeUtil,
} from '@/utils/date';

export const NEXT_TRANSITIONS: Partial<
  Record<
    BookingStatus,
    {
      nextStatus: BookingStatus;
      actionTitle: string;
      buttonLabel: string;
      promptMessage: string;
      icon: keyof typeof Feather.glyphMap;
    }
  >
> = {
  pending: {
    nextStatus: 'assigned',
    actionTitle: 'Accept & Queue for Wash',
    buttonLabel: 'Accept & Assign',
    promptMessage: 'Booking intake received. Confirm and prepare ticket for machine assignment.',
    icon: 'check-circle',
  },
  assigned: {
    nextStatus: 'in_progress',
    actionTitle: 'Start Washing & Drying',
    buttonLabel: 'Start Washing Cycle',
    promptMessage: 'Loads are loaded into the bay. Starting active cycle.',
    icon: 'play',
  },
  in_progress: {
    nextStatus: 'ready_for_pickup',
    actionTitle: 'Set Ready for Pickup',
    buttonLabel: 'Set Ready',
    promptMessage: 'Wash and fold completed. Packaged and stored on shelf.',
    icon: 'package',
  },
  ready_for_pickup: {
    nextStatus: 'completed',
    actionTitle: 'Complete & Handover',
    buttonLabel: 'Complete Handover',
    promptMessage: 'Customer has collected items and verified contents.',
    icon: 'check',
  },
};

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
