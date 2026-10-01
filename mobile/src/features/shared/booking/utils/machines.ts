import type { Booking, BookingMachine, BookingServiceType } from '@/types/booking';

export function isCompatibleMachine(machine: BookingMachine, service: BookingServiceType): boolean {
  const type = machine.type ?? (machine.code.startsWith('D') ? 'dryer' : 'washer');
  return service === 'wash' ? type === 'washer' : service === 'dry' ? type === 'dryer' : true;
}

export function isWaitingForMachine(booking: Booking): boolean {
  return (
    booking.slot_status === 'queued_waiting' &&
    ['pending', 'assigned', 'washing', 'in_progress'].includes(booking.status)
  );
}

export function machineQueueLabel(booking: Booking): string | null {
  if (!isWaitingForMachine(booking)) return null;
  const missing = [];
  if (booking.service_type !== 'dry' && !booking.assigned_washer_id) missing.push('washer');
  if (booking.service_type !== 'wash' && !booking.assigned_dryer_id) missing.push('dryer');
  return missing.length ? `Queued for ${missing.join(' & ')}` : null;
}
