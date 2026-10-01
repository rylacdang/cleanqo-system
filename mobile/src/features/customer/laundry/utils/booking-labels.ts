import type { Booking, BookingStatus } from '@/types/booking';
import { STATUS_CONFIG } from '@/features/shared/booking/constants/bookings';
import { getSelfServiceTransition } from '@/features/shared/booking/utils/self-service-transition';

export function getCustomerBookingStatusLabel(
  booking: Booking,
  status: BookingStatus = booking.status,
): string {
  if (booking.service_mode !== 'self_service') {
    return (status === booking.status && booking.status_label) || STATUS_CONFIG[status].label;
  }

  switch (status) {
    case 'pending':
    case 'assigned':
      return getSelfServiceTransition({ ...booking, status })
        ? 'Ready to Start'
        : 'Waiting for Machine';
    case 'in_progress':
      return booking.service_type === 'dry' ? 'Drying' : 'Washing';
    case 'washing':
      return 'Washing';
    case 'drying':
      return 'Drying';
    case 'folding':
      return 'Folding';
    case 'ready_for_pickup':
      return 'Laundry Ready';
    case 'completed':
      return 'Session Finished';
    default:
      return STATUS_CONFIG[status].label;
  }
}
