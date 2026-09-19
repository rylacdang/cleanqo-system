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
  assigned: 'in_progress',
  in_progress: 'ready_for_pickup',
  ready_for_pickup: 'completed',
};

export const statusCopy: Record<BookingStatus, { color: string; background: string }> = {
  pending: { color: '#B45309', background: '#FEF3C7' },
  assigned: { color: '#0369A1', background: '#E0F2FE' },
  in_progress: { color: '#0369A1', background: '#E0F2FE' },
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
