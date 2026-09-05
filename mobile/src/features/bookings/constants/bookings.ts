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
