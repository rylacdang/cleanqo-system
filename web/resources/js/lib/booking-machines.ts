import type {
    BookingItem,
    MachineOption,
    ServiceTypeKey,
} from '@/types/booking';

export function isCompatibleMachine(
    machine: MachineOption,
    service: ServiceTypeKey,
): boolean {
    const type =
        machine.type ?? (machine.code.startsWith('D') ? 'dryer' : 'washer');
    return service === 'wash'
        ? type === 'washer'
        : service === 'dry'
          ? type === 'dryer'
          : true;
}

export function isWaitingForMachine(booking: BookingItem): boolean {
    return (
        booking.intake_status !== 'awaiting_intake' &&
        booking.slot_status === 'queued_waiting' &&
        ['pending', 'assigned', 'washing', 'in_progress'].includes(
            booking.status,
        )
    );
}

export function getQueuePriorityLabel(booking: BookingItem): string | null {
    if (!isWaitingForMachine(booking)) return null;
    if (booking.queue_priority === 0) return 'Admin priority';
    if (booking.queue_priority === 1) return 'Loyalty priority';
    return null;
}
