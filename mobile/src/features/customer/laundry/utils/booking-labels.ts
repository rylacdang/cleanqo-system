import { t } from '@/localization';
import { getBookingStatusLabel } from '@/localization/labels';
import type { Booking, BookingStatus } from '@/types/booking';
import { STATUS_CONFIG } from '@/features/shared/booking/constants/bookings';
import { getSelfServiceTransition } from '@/features/shared/booking/utils/self-service-transition';

export function getCustomerBookingStatusLabel(
  booking: Booking,
  status: BookingStatus = booking.status,
): string {
  if (booking.intake_status === 'awaiting_intake' && status === 'pending')
    return t('Awaiting weighing');

  if (booking.service_mode !== 'self_service') {
    return (
      (status === booking.status && getBookingStatusLabel(booking.status, booking.status_label)) ||
      STATUS_CONFIG[status].label
    );
  }

  switch (status) {
    case 'pending':
    case 'assigned':
      return getSelfServiceTransition({ ...booking, status })
        ? t('Ready to Start')
        : t('Waiting for Machine');
    case 'in_progress':
      return booking.service_type === 'dry' ? t('Drying') : t('Washing');
    case 'washing':
      return t('Washing');
    case 'drying':
      return t('Drying');
    case 'folding':
      return t('Folding');
    case 'ready_for_pickup':
      return t('Laundry Ready');
    case 'completed':
      return t('Session Finished');
    default:
      return STATUS_CONFIG[status].label;
  }
}
