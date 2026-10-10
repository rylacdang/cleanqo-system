import { t } from '@/localization';
import type { Booking } from '@/types/booking';
import { isWaitingForMachine } from './machines';

export function formatQueuePriority(booking: Booking): string | null {
  if (!isWaitingForMachine(booking)) return null;

  if (booking.queue_priority === 0) return t('Admin priority');

  if (booking.queue_priority === 1) return t('Loyalty priority');

  return null;
}

export function formatMeasuredLoads(booking: Booking): string {
  if (booking.weight_kg == null || booking.loads_count == null) return t('Pending');

  return `${booking.weight_kg} kg · ${booking.loads_count} ${t('Load')}`;
}

export function formatBookingTotal(booking: Booking): string {
  return booking.total_amount == null
    ? t('Pending')
    : `₱${Number(booking.total_amount).toFixed(2)}`;
}
