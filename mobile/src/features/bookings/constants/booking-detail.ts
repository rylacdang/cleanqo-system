import Feather from '@expo/vector-icons/Feather';
import { Booking, BookingStatus, BookingStatusHistory } from '@/types/booking';

export const STATUS_CONFIG: Record<
  BookingStatus,
  {
    label: string;
    description: string;
    color: string;
    background: string;
    borderColor: string;
    icon: keyof typeof Feather.glyphMap;
    step: number;
  }
> = {
  pending: {
    label: 'Pending Intake',
    description: 'Awaiting intake confirmation or staff claim',
    color: '#B45309',
    background: '#FEF3C7',
    borderColor: '#FDE68A',
    icon: 'inbox',
    step: 1,
  },
  assigned: {
    label: 'Staff Claimed',
    description: 'Assigned to staff, queued for washing bay',
    color: '#0369A1',
    background: '#E0F2FE',
    borderColor: '#BAE6FD',
    icon: 'user-check',
    step: 2,
  },
  in_progress: {
    label: 'In Progress',
    description: 'Wash, dry or fold cycle running in bay',
    color: '#0284C7',
    background: '#E0F2FE',
    borderColor: '#7DD3FC',
    icon: 'refresh-cw',
    step: 3,
  },
  ready_for_pickup: {
    label: 'Ready for Pickup',
    description: 'Cleaned, folded & packaged at the pickup shelf',
    color: '#7C3AED',
    background: '#EDE9FE',
    borderColor: '#DDD6FE',
    icon: 'package',
    step: 4,
  },
  completed: {
    label: 'Completed',
    description: 'Picked up by customer and payment settled',
    color: '#047857',
    background: '#D1FAE5',
    borderColor: '#A7F3D0',
    icon: 'check-circle',
    step: 5,
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Booking cancelled or voided by customer/staff',
    color: '#BE123C',
    background: '#FFE4E6',
    borderColor: '#FECDD3',
    icon: 'x-circle',
    step: 0,
  },
};

export const STEPS = [
  { step: 1, key: 'pending', label: 'Intake' },
  { step: 2, key: 'assigned', label: 'Claimed' },
  { step: 3, key: 'in_progress', label: 'In Wash' },
  { step: 4, key: 'ready_for_pickup', label: 'Ready' },
  { step: 5, key: 'completed', label: 'Done' },
];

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
