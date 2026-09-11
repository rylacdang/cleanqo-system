import Feather from '@expo/vector-icons/Feather';
import { Booking, BookingStatus, BookingStatusHistory } from '@/types/booking';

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
    actionTitle: 'Mark Ready for Pickup',
    buttonLabel: 'Mark Ready for Pickup',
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

export function formatFullDate(value: string | null | undefined): string {
  if (!value) return 'Not recorded';
  try {
    const d = new Date(value);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return String(value);
  }
}

export function formatRelativeTime(value: string | null | undefined): string {
  if (!value) return '';
  try {
    const d = new Date(value);
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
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
