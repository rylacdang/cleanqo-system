<?php

namespace App\Services\Booking;

use App\Enums\BookingIntakeStatus;
use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Jobs\AssignQueuedBookings;
use App\Models\Booking;
use App\Models\Machine;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Services\OperationService;
use Illuminate\Support\Carbon;

class MachineCycleManager
{
    public function __construct(
        private readonly OperationService $operationServices,
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly MachineRepositoryInterface $machineRepo
    ) {}

    /**
     * Reserve a machine for a booking (marks machine as in use / reserved so no one else takes it, but timer is not running).
     */
    public function reserve(int $machineId, Booking $booking): void
    {
        $this->operationServices->transaction(function () use ($machineId, $booking) {
            if ($booking->intake_status === BookingIntakeStatus::AWAITING_INTAKE) {
                abort(422, 'Receive and weigh the laundry before processing.');
            }
            /** @var Machine|null $targetMachine */
            $targetMachine = $this->machineRepo->findForUpdate($machineId);
            $alreadyReservedForBooking = $targetMachine
                && $targetMachine->status === MachineStatus::RESERVED
                && $targetMachine->current_order_reference === $booking->booking_code;

            if (! $targetMachine || (! $alreadyReservedForBooking && $targetMachine->status !== MachineStatus::AVAILABLE)) {
                abort(409, 'The selected machine is no longer available.');
            }

            if (! $alreadyReservedForBooking && $this->bookingRepo->hasEarlierMachineWaiter($targetMachine->type, $booking->id)) {
                abort(422, 'A higher-priority or earlier intake is waiting for this machine type.');
            }

            if ($targetMachine && ! $alreadyReservedForBooking) {
                $this->machineRepo->update($targetMachine, [
                    'status' => MachineStatus::RESERVED,
                    'current_cycle_mode' => null,
                    'current_cycle_started_at' => null,
                    'current_cycle_ends_at' => null,
                    'current_cycle_duration_minutes' => null,
                    'current_customer_name' => $booking->customer_name,
                    'current_order_reference' => $booking->booking_code,
                    'current_cycle_notes' => 'Reserved for booking intake',
                ]);
            }

        });
    }

    /**
     * Start physical machine cycle timer when customer or staff begins washing/drying (In Progress).
     */
    public function start(int $machineId, Booking $booking): void
    {
        $this->operationServices->transaction(function () use ($machineId, $booking) {
            if ($booking->intake_status === BookingIntakeStatus::AWAITING_INTAKE) {
                abort(422, 'Receive and weigh the laundry before processing.');
            }
            /** @var Machine|null $targetMachine */
            $targetMachine = $this->machineRepo->findForUpdate($machineId);
            $alreadyRunningForBooking = $targetMachine
                && $targetMachine->status === MachineStatus::RUNNING
                && $targetMachine->current_order_reference === $booking->booking_code;

            if (! $targetMachine || (! $alreadyRunningForBooking && ! in_array($targetMachine->status, [MachineStatus::AVAILABLE, MachineStatus::RESERVED], true))) {
                abort(409, 'The selected machine is no longer available for this cycle.');
            }

            if ($targetMachine->status === MachineStatus::RESERVED && $targetMachine->current_order_reference !== $booking->booking_code) {
                abort(409, 'The selected machine is reserved for another booking.');
            }

            if ($alreadyRunningForBooking
                && $targetMachine->current_cycle_mode
                && $targetMachine->current_cycle_started_at
                && $targetMachine->current_cycle_ends_at) {
                return;
            }

            if ($targetMachine->status === MachineStatus::AVAILABLE
                && $this->bookingRepo->hasEarlierMachineWaiter($targetMachine->type, $booking->id)) {
                abort(422, 'A higher-priority or earlier intake is waiting for this machine type.');
            }

            if ($targetMachine) {
                $cycleMode = $targetMachine->isDryer() ? MachineCycleMode::DRY : MachineCycleMode::WASH;
                $duration = $targetMachine->duration_minutes ?: $cycleMode->defaultDurationMinutes();

                $this->machineRepo->update($targetMachine, [
                    'status' => MachineStatus::RUNNING,
                    'current_cycle_mode' => $cycleMode,
                    'current_cycle_started_at' => Carbon::now(),
                    'current_cycle_ends_at' => Carbon::now()->addMinutes($duration),
                    'current_cycle_duration_minutes' => $duration,
                    'current_customer_name' => $booking->customer_name,
                    'current_order_reference' => $booking->booking_code,
                    'current_cycle_notes' => null,
                    'paused_at' => null,
                    'paused_remaining_seconds' => null,
                    'total_cycles_count' => $targetMachine->total_cycles_count + 1,
                ]);
            }

        });
    }

    /**
     * Mark machine as completed when cycle finishes and booking is ready for pickup.
     */
    public function complete(int $machineId, string $bookingCode): void
    {
        $this->operationServices->transaction(function () use ($machineId, $bookingCode) {
            /** @var Machine|null $machine */
            $machine = $this->machineRepo->findForUpdate($machineId);
            if ($machine && $machine->current_order_reference === $bookingCode
                && ! in_array($machine->status, [MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER], true)) {
                $this->machineRepo->update($machine, [
                    'status' => MachineStatus::COMPLETED,
                    'current_cycle_ends_at' => Carbon::now(),
                ]);
            }
        });
    }

    /**
     * Release a machine back to available status when booking completes or cycle finishes.
     */
    public function release(int $machineId, string $bookingCode): void
    {
        $this->operationServices->transaction(function () use ($machineId, $bookingCode) {
            /** @var Machine|null $machine */
            $machine = $this->machineRepo->findForUpdate($machineId);
            if ($machine && ($machine->current_order_reference === $bookingCode || empty($machine->current_order_reference))) {
                $wasAvailable = $machine->status === MachineStatus::AVAILABLE;
                $this->machineRepo->update($machine, [
                    'status' => in_array($machine->status, [MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER], true)
                        ? $machine->status : MachineStatus::AVAILABLE,
                    'current_cycle_mode' => null,
                    'current_cycle_started_at' => null,
                    'current_cycle_ends_at' => null,
                    'current_cycle_duration_minutes' => null,
                    'current_customer_name' => null,
                    'current_order_reference' => null,
                    'current_cycle_notes' => null,
                ]);

                if (! $wasAvailable) {
                    AssignQueuedBookings::dispatch()->afterCommit();
                }
            }

        });
    }
}
