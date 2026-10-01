import type { Booking } from '@/types/booking';
import { getNextBookingTransition, type BookingTransition } from '../constants/bookings';

export function getSelfServiceTransition(booking: Booking): BookingTransition | null {
  if (booking.service_mode !== 'self_service') return null;
  if (booking.status === 'pending' || booking.status === 'assigned') {
    const hasMachine =
      booking.service_type === 'dry' ? booking.assigned_dryer_id : booking.assigned_washer_id;
    if (!hasMachine) return null;
    const label = booking.service_type === 'dry' ? 'Start Drying Cycle' : 'Start Washing Cycle';
    return {
      nextStatus: 'in_progress',
      actionTitle: label,
      buttonLabel: label,
      promptMessage: 'Load your laundry into the assigned machine and start the cycle.',
      icon: 'play',
    };
  }
  const transition = getNextBookingTransition(booking);
  if (transition?.nextStatus === 'drying' && !booking.assigned_dryer_id) return null;
  return transition;
}
