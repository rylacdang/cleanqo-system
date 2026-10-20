import { t } from '@/localization';
import Feather from '@expo/vector-icons/Feather';
import { BookingMachine, BookingServiceType, BookingStatus } from '@/types/booking';
import { getInterruptedCycle } from '../utils/machines';

export type QueueFilter = 'all' | 'unassigned' | 'mine' | 'completed';

export const FILTER_TABS: { value: QueueFilter; label: string }[] = [
  {
    value: 'all',
    get label() {
      return t('All');
    },
  },
  {
    value: 'unassigned',
    get label() {
      return t('Unassigned');
    },
  },
  {
    value: 'mine',
    get label() {
      return t('My work');
    },
  },
  {
    value: 'completed',
    get label() {
      return t('Completed');
    },
  },
];

export const SERVICE_TYPES: { value: BookingServiceType; label: string }[] = [
  {
    value: 'wash_and_dry_and_fold',
    get label() {
      return t('Wash, dry & fold');
    },
  },
  {
    value: 'wash_and_dry',
    get label() {
      return t('Wash & dry');
    },
  },
  {
    value: 'wash',
    get label() {
      return t('Wash only');
    },
  },
  {
    value: 'dry',
    get label() {
      return t('Dry only');
    },
  },
];

export const SERVICE_OPTIONS = [
  {
    value: 'wash_and_dry_and_fold' as BookingServiceType,
    get label() {
      return t('Wash, dry & fold');
    },
    price: 275,
  },
  {
    value: 'wash_and_dry' as BookingServiceType,
    get label() {
      return t('Wash & dry');
    },
    price: 160,
  },
  {
    value: 'wash' as BookingServiceType,
    get label() {
      return t('Wash only');
    },
    price: 80,
  },
  {
    value: 'dry' as BookingServiceType,
    get label() {
      return t('Dry only');
    },
    price: 80,
  },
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
    get label() {
      return t('Pending Intake');
    },
    get description() {
      return t('Awaiting intake confirmation or staff claim');
    },
    color: '#B45309',
    background: '#FEF3C7',
    borderColor: '#FDE68A',
    icon: 'inbox',
    step: 1,
  },
  assigned: {
    get label() {
      return t('Staff Claimed');
    },
    get description() {
      return t('Assigned to staff, queued for washing bay');
    },
    color: '#0369A1',
    background: '#E0F2FE',
    borderColor: '#BAE6FD',
    icon: 'user-check',
    step: 2,
  },
  in_progress: {
    get label() {
      return t('In Progress');
    },
    get description() {
      return t('Laundry processing cycle running in bay');
    },
    color: '#0284C7',
    background: '#E0F2FE',
    borderColor: '#7DD3FC',
    icon: 'refresh-cw',
    step: 3,
  },
  washing: {
    get label() {
      return t('Washing Cycle');
    },
    get description() {
      return t('Active wash cycle running in washer bay');
    },
    color: '#0284C7',
    background: '#E0F2FE',
    borderColor: '#7DD3FC',
    icon: 'refresh-cw',
    step: 3,
  },
  drying: {
    get label() {
      return t('Drying Cycle');
    },
    get description() {
      return t('Tumble drying running in dryer bay');
    },
    color: '#D97706',
    background: '#FEF3C7',
    borderColor: '#FDE68A',
    icon: 'wind',
    step: 4,
  },
  folding: {
    get label() {
      return t('Folding & Packaging');
    },
    get description() {
      return t('Staff is folding and packaging the clean laundry');
    },
    color: '#6366F1',
    background: '#EEF2FF',
    borderColor: '#C7D2FE',
    icon: 'layers',
    step: 5,
  },
  ready_for_pickup: {
    get label() {
      return t('Ready for Pickup');
    },
    get description() {
      return t('Cleaned, folded & packaged at the pickup shelf');
    },
    color: '#7C3AED',
    background: '#EDE9FE',
    borderColor: '#DDD6FE',
    icon: 'package',
    step: 6,
  },
  completed: {
    get label() {
      return t('Completed');
    },
    get description() {
      return t('Picked up by customer and payment settled');
    },
    color: '#047857',
    background: '#D1FAE5',
    borderColor: '#A7F3D0',
    icon: 'check-circle',
    step: 7,
  },
  cancelled: {
    get label() {
      return t('Cancelled');
    },
    get description() {
      return t('Booking cancelled or voided by customer/staff');
    },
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
  assigned_washer?: BookingMachine | null;
  assigned_dryer?: BookingMachine | null;
  assigned_machine?: BookingMachine | null;
  slot_status?: string;
  intake_status?: 'awaiting_intake' | 'confirmed';
}): BookingTransition | null {
  if (booking.intake_status === 'awaiting_intake') return null;
  const { status, service_type, assigned_dryer_id } = booking;

  const interruptedCycle = getInterruptedCycle(booking);

  if (interruptedCycle) {
    return {
      nextStatus: interruptedCycle.stage,
      actionTitle: t('Restart interrupted cycle'),
      buttonLabel: t('Restart cycle'),
      promptMessage: t('Move the laundry to the replacement machine and start a fresh cycle.'),
      icon: 'refresh-cw',
    };
  }

  switch (status) {
    case 'pending':
      return {
        nextStatus: 'assigned',
        actionTitle:
          service_type === 'dry' ? t('Accept & Queue for Dry') : t('Accept & Queue for Wash'),
        buttonLabel: t('Accept & Assign'),
        promptMessage: t(
          'Booking intake received. Confirm and prepare ticket for machine assignment.',
        ),
        icon: 'check-circle',
      };

    case 'assigned':
      if (service_type === 'dry') {
        return {
          nextStatus: 'drying',
          actionTitle: t('Start Dryer Cycle'),
          buttonLabel: t('Start Dryer'),
          promptMessage: t('Load laundry into assigned dryer and start the tumble dry cycle.'),
          icon: 'play',
        };
      }
      return {
        nextStatus: 'washing',
        actionTitle: t('Start Washer Cycle'),
        buttonLabel: t('Start Washer'),
        promptMessage: t('Load laundry into assigned washer and start the active wash cycle.'),
        icon: 'play',
      };

    case 'washing':
    case 'in_progress':
      if (service_type === 'wash' || service_type === 'dry') {
        return {
          nextStatus: 'ready_for_pickup',
          actionTitle: t('Set Ready for Pickup'),
          buttonLabel: t('Set Ready'),
          promptMessage: t('Wash cycle completed. Laundry is packaged and placed on pickup shelf.'),
          icon: 'package',
        };
      }
      return {
        nextStatus: 'drying',
        actionTitle: t('Transfer & Start Dryer'),
        buttonLabel: t('Start Dryer'),
        promptMessage: t('Transfer washed wet clothes into the dryer bay and begin drying cycle.'),
        icon: 'wind',
        requiresDryerSelection: !assigned_dryer_id,
      };

    case 'drying':
      if (service_type === 'wash_and_dry_and_fold') {
        return {
          nextStatus: 'folding',
          actionTitle: t('Unload & Start Folding'),
          buttonLabel: t('Start Folding'),
          promptMessage: t(
            'Dry cycle complete. Remove laundry from dryer and begin folding service.',
          ),
          icon: 'layers',
        };
      }
      return {
        nextStatus: 'ready_for_pickup',
        actionTitle: t('Set Ready for Pickup'),
        buttonLabel: t('Set Ready'),
        promptMessage: t('Drying completed. Package laundry and move to pickup station.'),
        icon: 'package',
      };

    case 'folding':
      return {
        nextStatus: 'ready_for_pickup',
        actionTitle: t('Set Ready for Pickup'),
        buttonLabel: t('Set Ready'),
        get promptMessage() {
          return t('All clothes folded, inspected, and packaged for pickup.');
        },
        icon: 'package',
      };

    case 'ready_for_pickup':
      return {
        nextStatus: 'completed',
        actionTitle: t('Complete & Handover'),
        buttonLabel: t('Complete Handover'),
        promptMessage: t('Customer has collected items and verified contents.'),
        icon: 'check',
      };

    default:
      return null;
  }
}

export const NEXT_TRANSITIONS: Partial<Record<BookingStatus, BookingTransition>> = {
  pending: {
    nextStatus: 'assigned',
    get actionTitle() {
      return t('Accept & Queue for Wash');
    },
    get buttonLabel() {
      return t('Accept & Assign');
    },
    get promptMessage() {
      return t('Booking intake received. Confirm and prepare ticket for machine assignment.');
    },
    icon: 'check-circle',
  },
  assigned: {
    nextStatus: 'washing',
    get actionTitle() {
      return t('Start Washer Cycle');
    },
    get buttonLabel() {
      return t('Start Washer');
    },
    get promptMessage() {
      return t('Loads are loaded into the bay. Starting active washer cycle.');
    },
    icon: 'play',
  },
  washing: {
    nextStatus: 'drying',
    get actionTitle() {
      return t('Start Dryer Cycle');
    },
    get buttonLabel() {
      return t('Start Dryer');
    },
    get promptMessage() {
      return t('Transfer wet clothes into the dryer bay and begin drying cycle.');
    },
    icon: 'wind',
  },
  drying: {
    nextStatus: 'ready_for_pickup',
    get actionTitle() {
      return t('Set Ready for Pickup');
    },
    get buttonLabel() {
      return t('Set Ready');
    },
    get promptMessage() {
      return t('Drying completed. Packaged and stored on shelf.');
    },
    icon: 'package',
  },
  folding: {
    nextStatus: 'ready_for_pickup',
    get actionTitle() {
      return t('Set Ready for Pickup');
    },
    get buttonLabel() {
      return t('Set Ready');
    },
    get promptMessage() {
      return t('Folding finished. Packaged and stored on shelf.');
    },
    icon: 'package',
  },
  in_progress: {
    nextStatus: 'ready_for_pickup',
    get actionTitle() {
      return t('Set Ready for Pickup');
    },
    get buttonLabel() {
      return t('Set Ready');
    },
    get promptMessage() {
      return t('Wash and fold completed. Packaged and stored on shelf.');
    },
    icon: 'package',
  },
  ready_for_pickup: {
    nextStatus: 'completed',
    get actionTitle() {
      return t('Complete & Handover');
    },
    get buttonLabel() {
      return t('Complete Handover');
    },
    get promptMessage() {
      return t('Customer has collected items and verified contents.');
    },
    icon: 'check',
  },
};
