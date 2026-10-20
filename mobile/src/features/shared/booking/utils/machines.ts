import { t } from '@/localization';
import type { Booking, BookingMachine, BookingServiceType, BookingStatus } from '@/types/booking';

export function getInterruptedCycle(
  booking: Pick<Booking, 'status' | 'service_type'> &
    Partial<
      Pick<Booking, 'assigned_washer' | 'assigned_dryer' | 'assigned_machine' | 'slot_status'>
    >,
): { stage: 'washing' | 'drying'; machine: BookingMachine | null; readyToRestart: boolean } | null {
  const stage =
    booking.status === 'drying' ||
    (booking.status === 'in_progress' && booking.service_type === 'dry')
      ? 'drying'
      : booking.status === 'washing' || booking.status === 'in_progress'
        ? 'washing'
        : null;

  if (!stage) return null;

  const type = stage === 'drying' ? 'dryer' : 'washer';
  const machine =
    (type === 'dryer' ? booking.assigned_dryer : booking.assigned_washer) ??
    (booking.assigned_machine?.type === type ? booking.assigned_machine : null);

  if (
    (!machine && booking.slot_status === 'queued_waiting') ||
    (machine && ['reserved', 'maintenance', 'out_of_order'].includes(machine.status))
  ) {
    return { stage, machine, readyToRestart: machine?.status === 'reserved' };
  }

  return null;
}

export function getMachineStartBlockReason(
  booking: Booking,
  nextStatus: BookingStatus | undefined,
): string | null {
  if (booking.intake_status === 'awaiting_intake') return t('Awaiting weighing');

  if (!nextStatus || !['washing', 'drying', 'in_progress'].includes(nextStatus)) return null;

  const type =
    nextStatus === 'drying' || (nextStatus === 'in_progress' && booking.service_type === 'dry')
      ? 'dryer'
      : 'washer';
  const assigned = type === 'washer' ? booking.assigned_washer : booking.assigned_dryer;
  const legacy = booking.assigned_machine;
  const legacyType =
    legacy?.type ??
    (legacy?.code.startsWith('D') ? 'dryer' : legacy?.code.startsWith('W') ? 'washer' : null);
  const machineId =
    (type === 'washer' ? booking.assigned_washer_id : booking.assigned_dryer_id) ??
    assigned?.id ??
    (legacyType === type ? booking.assigned_machine_id : null);

  if (!machineId) return t('Waiting for {value1}', { value1: type });

  const machine = assigned?.id === machineId ? assigned : legacy?.id === machineId ? legacy : null;

  if (machine && !['available', 'reserved'].includes(machine.status)) {
    return t('{value1} unavailable', { value1: type === 'washer' ? t('Washer') : t('Dryer') });
  }

  return null;
}

export function isCompatibleMachine(machine: BookingMachine, service: BookingServiceType): boolean {
  const type = machine.type ?? (machine.code.startsWith('D') ? 'dryer' : 'washer');

  return service === 'wash' ? type === 'washer' : service === 'dry' ? type === 'dryer' : true;
}

export function isWaitingForMachine(booking: Booking): boolean {
  return (
    booking.intake_status !== 'awaiting_intake' &&
    booking.slot_status === 'queued_waiting' &&
    ['pending', 'assigned', 'washing', 'in_progress', 'drying'].includes(booking.status)
  );
}

export function getPendingMachineTypes(booking: Booking): ('washer' | 'dryer')[] {
  if (!isWaitingForMachine(booking)) return [];

  const missing: ('washer' | 'dryer')[] = [];

  if (booking.service_type !== 'dry' && !booking.assigned_washer_id && !booking.assigned_washer) {
    missing.push('washer');
  }

  if (booking.service_type !== 'wash' && !booking.assigned_dryer_id && !booking.assigned_dryer) {
    missing.push('dryer');
  }

  return missing;
}

export function machineQueueLabel(booking: Booking): string | null {
  const missing = getPendingMachineTypes(booking);

  return missing.length ? t('Queued for {value1}', { value1: missing.join(' & ') }) : null;
}
