import Feather from '@expo/vector-icons/Feather';
import { BookingServiceType, BookingStatus } from '@/types/booking';

export type QueueFilter = 'all' | 'unassigned' | 'mine' | 'completed';

export const FILTER_TABS: { value: QueueFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unassigned', label: 'Unassigned' },
  { value: 'mine', label: 'My work' },
  { value: 'completed', label: 'Completed' },
];

export const SERVICE_TYPES: { value: BookingServiceType; label: string }[] = [
  { value: 'wash_and_dry_and_fold', label: 'Wash, dry & fold' },
  { value: 'wash_and_dry', label: 'Wash & dry' },
  { value: 'wash', label: 'Wash only' },
  { value: 'dry', label: 'Dry only' },
];

export const SERVICE_OPTIONS = [
  { value: 'wash_and_dry_and_fold' as BookingServiceType, label: 'Wash, dry & fold', price: 275 },
  { value: 'wash_and_dry' as BookingServiceType, label: 'Wash & dry', price: 160 },
  { value: 'wash' as BookingServiceType, label: 'Wash only', price: 80 },
  { value: 'dry' as BookingServiceType, label: 'Dry only', price: 80 },
];

export const WEIGHT_PRESETS = [2, 4, 6, 8] as const;

export const MAX_DRUM_CAPACITY_KG = 8.0;

export const nextStatus: Partial<Record<BookingStatus, BookingStatus>> = {
  pending: 'assigned',
  assigned: 'washing',
  washing: 'drying',
  drying: 'folding',
  folding: 'ready_for_pickup',
  in_progress: 'ready_for_pickup',
  ready_for_pickup: 'completed',
};

export const statusCopy: Record<BookingStatus, { color: string; background: string }> = {
  pending: { color: '#B45309', background: '#FEF3C7' },
  assigned: { color: '#0369A1', background: '#E0F2FE' },
  in_progress: { color: '#0369A1', background: '#E0F2FE' },
  washing: { color: '#0284C7', background: '#E0F2FE' },
  drying: { color: '#D97706', background: '#FEF3C7' },
  folding: { color: '#6366F1', background: '#EEF2FF' },
  ready_for_pickup: { color: '#7C3AED', background: '#EDE9FE' },
  completed: { color: '#047857', background: '#D1FAE5' },
  cancelled: { color: '#BE123C', background: '#FFE4E6' },
};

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
    description: 'Laundry processing cycle running in bay',
    color: '#0284C7',
    background: '#E0F2FE',
    borderColor: '#7DD3FC',
    icon: 'refresh-cw',
    step: 3,
  },
  washing: {
    label: 'Washing Cycle',
    description: 'Active wash cycle running in washer bay',
    color: '#0284C7',
    background: '#E0F2FE',
    borderColor: '#7DD3FC',
    icon: 'refresh-cw',
    step: 3,
  },
  drying: {
    label: 'Drying Cycle',
    description: 'Tumble drying running in dryer bay',
    color: '#D97706',
    background: '#FEF3C7',
    borderColor: '#FDE68A',
    icon: 'wind',
    step: 4,
  },
  folding: {
    label: 'Folding & Packaging',
    description: 'Staff is folding and packaging the clean laundry',
    color: '#6366F1',
    background: '#EEF2FF',
    borderColor: '#C7D2FE',
    icon: 'layers',
    step: 5,
  },
  ready_for_pickup: {
    label: 'Ready for Pickup',
    description: 'Cleaned, folded & packaged at the pickup shelf',
    color: '#7C3AED',
    background: '#EDE9FE',
    borderColor: '#DDD6FE',
    icon: 'package',
    step: 6,
  },
  completed: {
    label: 'Completed',
    description: 'Picked up by customer and payment settled',
    color: '#047857',
    background: '#D1FAE5',
    borderColor: '#A7F3D0',
    icon: 'check-circle',
    step: 7,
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

export interface BookingTransition {
  nextStatus: BookingStatus;
  actionTitle: string;
  buttonLabel: string;
  promptMessage: string;
  icon: keyof typeof Feather.glyphMap;
  requiresDryerSelection?: boolean;
}

export function getNextBookingTransition(booking: {
  status: BookingStatus;
  service_type: BookingServiceType;
  assigned_dryer_id?: number | null;
}): BookingTransition | null {
  const { status, service_type, assigned_dryer_id } = booking;

  switch (status) {
    case 'pending':
      return {
        nextStatus: 'assigned',
        actionTitle: service_type === 'dry' ? 'Accept & Queue for Dry' : 'Accept & Queue for Wash',
        buttonLabel: 'Accept & Assign',
        promptMessage:
          'Booking intake received. Confirm and prepare ticket for machine assignment.',
        icon: 'check-circle',
      };

    case 'assigned':
      if (service_type === 'dry') {
        return {
          nextStatus: 'drying',
          actionTitle: 'Start Dryer Cycle',
          buttonLabel: 'Start Dryer',
          promptMessage: 'Load laundry into assigned dryer and start the tumble dry cycle.',
          icon: 'play',
        };
      }
      return {
        nextStatus: 'washing',
        actionTitle: 'Start Washer Cycle',
        buttonLabel: 'Start Washer',
        promptMessage: 'Load laundry into assigned washer and start the active wash cycle.',
        icon: 'play',
      };

    case 'washing':
    case 'in_progress':
      if (service_type === 'wash' || service_type === 'dry') {
        return {
          nextStatus: 'ready_for_pickup',
          actionTitle: 'Set Ready for Pickup',
          buttonLabel: 'Set Ready',
          promptMessage: 'Wash cycle completed. Laundry is packaged and placed on pickup shelf.',
          icon: 'package',
        };
      }
      return {
        nextStatus: 'drying',
        actionTitle: 'Transfer & Start Dryer',
        buttonLabel: 'Start Dryer',
        promptMessage: 'Transfer washed wet clothes into the dryer bay and begin drying cycle.',
        icon: 'wind',
        requiresDryerSelection: !assigned_dryer_id,
      };

    case 'drying':
      if (service_type === 'wash_and_dry_and_fold') {
        return {
          nextStatus: 'folding',
          actionTitle: 'Unload & Start Folding',
          buttonLabel: 'Start Folding',
          promptMessage: 'Dry cycle complete. Remove laundry from dryer and begin folding service.',
          icon: 'layers',
        };
      }
      return {
        nextStatus: 'ready_for_pickup',
        actionTitle: 'Set Ready for Pickup',
        buttonLabel: 'Set Ready',
        promptMessage: 'Drying completed. Package laundry and move to pickup station.',
        icon: 'package',
      };

    case 'folding':
      return {
        nextStatus: 'ready_for_pickup',
        actionTitle: 'Set Ready for Pickup',
        buttonLabel: 'Set Ready',
        promptMessage: 'All clothes folded, inspected, and packaged for pickup.',
        icon: 'package',
      };

    case 'ready_for_pickup':
      return {
        nextStatus: 'completed',
        actionTitle: 'Complete & Handover',
        buttonLabel: 'Complete Handover',
        promptMessage: 'Customer has collected items and verified contents.',
        icon: 'check',
      };

    default:
      return null;
  }
}

export const NEXT_TRANSITIONS: Partial<Record<BookingStatus, BookingTransition>> = {
  pending: {
    nextStatus: 'assigned',
    actionTitle: 'Accept & Queue for Wash',
    buttonLabel: 'Accept & Assign',
    promptMessage: 'Booking intake received. Confirm and prepare ticket for machine assignment.',
    icon: 'check-circle',
  },
  assigned: {
    nextStatus: 'washing',
    actionTitle: 'Start Washer Cycle',
    buttonLabel: 'Start Washer',
    promptMessage: 'Loads are loaded into the bay. Starting active washer cycle.',
    icon: 'play',
  },
  washing: {
    nextStatus: 'drying',
    actionTitle: 'Start Dryer Cycle',
    buttonLabel: 'Start Dryer',
    promptMessage: 'Transfer wet clothes into the dryer bay and begin drying cycle.',
    icon: 'wind',
  },
  drying: {
    nextStatus: 'ready_for_pickup',
    actionTitle: 'Set Ready for Pickup',
    buttonLabel: 'Set Ready',
    promptMessage: 'Drying completed. Packaged and stored on shelf.',
    icon: 'package',
  },
  folding: {
    nextStatus: 'ready_for_pickup',
    actionTitle: 'Set Ready for Pickup',
    buttonLabel: 'Set Ready',
    promptMessage: 'Folding finished. Packaged and stored on shelf.',
    icon: 'package',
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
