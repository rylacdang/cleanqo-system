import { t } from '@/localization';
import type { Booking } from '@/types/booking';
import { getNextBookingTransition, type BookingTransition } from '../constants/bookings';
import { getMachineStartBlockReason } from './machines';

export function getSelfServiceTransition(booking: Booking): BookingTransition | null {
  if (booking.intake_status === 'awaiting_intake' || booking.service_mode !== 'self_service')
    return null;

  const transition = getNextBookingTransition(
    booking.status === 'pending' ? { ...booking, status: 'assigned' } : booking,
  );

  if (getMachineStartBlockReason(booking, transition?.nextStatus)) return null;

  if (!transition) return null;

  switch (transition.nextStatus) {
    case 'folding':
      return {
        ...transition,
        promptMessage: t('Remove your dry laundry from the dryer and start folding your clothes.'),
      };
    case 'ready_for_pickup':
      return {
        ...transition,
        actionTitle: t('Mark Laundry Ready'),
        buttonLabel: t('Mark Laundry Ready'),
        promptMessage: t(
          'Make sure your laundry is finished and removed from the machine, then mark it ready.',
        ),
      };
    case 'completed':
      return {
        ...transition,
        actionTitle: t('Finish Session'),
        buttonLabel: t('Finish Session'),
        promptMessage: t(
          'Confirm you have collected your laundry and left the machine empty to finish your session.',
        ),
      };
    default:
      return transition;
  }
}
