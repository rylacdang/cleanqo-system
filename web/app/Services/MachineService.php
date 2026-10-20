<?php

namespace App\Services;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Events\BookingStatusUpdated;
use App\Jobs\AssignQueuedBookings;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Services\Booking\BookingService;
use App\Services\Booking\MachineCycleManager;

class MachineService
{
    public function __construct(
        private readonly OperationService $operationServices,
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly MachineLog $machineLog,
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly BookingService $bookings,
        private readonly MachineCycleManager $cycles,
    ) {}

    /**
     * Update machine specifications and metadata.
     */
    public function updateMachine(int $id, array $data): Machine
    {
        return $this->operationServices->transaction(function () use ($id, $data) {
            /** @var Machine $machine */
            $machine = $this->machineRepo->findOrFail($id);

            if (! isset($data['duration_minutes'])) {
                if ($machine->isWasher() && isset($data['wash_duration_minutes'])) {
                    $data['duration_minutes'] = (int) $data['wash_duration_minutes'];
                } elseif ($machine->isDryer() && isset($data['dry_duration_minutes'])) {
                    $data['duration_minutes'] = (int) $data['dry_duration_minutes'];
                }
            }

            $this->machineRepo->update($machine, $data);

            return $machine;

        });
    }

    /**
     * Update machine operational status, handle state cleanup, and record audit log.
     */
    public function updateStatus(Machine $machine, MachineStatus $newStatus, ?string $notes = null, ?int $actorUserId = null): Machine
    {
        return $this->operationServices->transaction(function () use ($machine, $newStatus, $notes, $actorUserId) {
            $locked = $this->machineRepo->findForUpdate($machine->id) ?? $machine;
            abort_if($newStatus === MachineStatus::PAUSED, 422, 'Use Temporarily close operation to pause machine cycles.');
            $previousStatus = $locked->status;

            abort_if(
                $newStatus === MachineStatus::AVAILABLE
                    && in_array($previousStatus, [MachineStatus::RUNNING, MachineStatus::PAUSED], true),
                422,
                'Finish the cycle and mark the machine Completed before unloading it or setting it Available.',
            );

            abort_if(
                $newStatus === MachineStatus::COMPLETED
                    && in_array($previousStatus, [MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER], true),
                422,
                'An interrupted machine cannot be marked completed.',
            );

            $action = match ($newStatus) {
                MachineStatus::AVAILABLE => ($previousStatus === MachineStatus::COMPLETED ? 'unloaded' : 'status_changed'),
                MachineStatus::MAINTENANCE => 'maintenance_logged',
                default => 'status_changed',
            };

            $updates = ['status' => $newStatus];

            if ($newStatus === MachineStatus::AVAILABLE) {
                $updates['current_cycle_mode'] = null;
                $updates['current_cycle_started_at'] = null;
                $updates['current_cycle_ends_at'] = null;
                $updates['current_cycle_duration_minutes'] = null;
                $updates['current_customer_name'] = null;
                $updates['current_order_reference'] = null;
                $updates['current_cycle_notes'] = null;
            } elseif ($newStatus === MachineStatus::MAINTENANCE) {
                $updates['last_maintenance_at'] = now();
                if ($notes !== null) {
                    $updates['notes'] = $notes;
                }
            } elseif ($newStatus === MachineStatus::OUT_OF_ORDER) {
                if ($notes !== null) {
                    $updates['notes'] = $notes;
                }
            } elseif ($newStatus === MachineStatus::COMPLETED) {
                if ($locked->status === MachineStatus::RUNNING && ! $locked->current_cycle_ends_at) {
                    $updates['current_cycle_ends_at'] = now();
                }
            }

            // Synchronize attached self-service or active booking if present
            $orderRef = $locked->current_order_reference;
            $activeBooking = $orderRef ? $this->bookingRepo->findByCode($orderRef) : null;

            if (! $activeBooking) {
                $activeBooking = $this->bookingRepo->findActiveByMachineId($locked->id);
            }

            if ($activeBooking && ! in_array($locked->id, [
                $activeBooking->assigned_machine_id,
                $activeBooking->assigned_washer_id,
                $activeBooking->assigned_dryer_id,
            ], true)) {
                $activeBooking = null;
            }

            $previousBookingStatus = $activeBooking?->status;

            $isUnusedDryerReservation = $activeBooking
                && $previousStatus === MachineStatus::RESERVED
                && $locked->isDryer()
                && $activeBooking->service_type->requiresWasher()
                && in_array($activeBooking->status, [BookingStatus::WASHING, BookingStatus::IN_PROGRESS], true);

            $releaseReservation = $activeBooking
                && (in_array($activeBooking->status, [BookingStatus::PENDING, BookingStatus::ASSIGNED], true)
                    || $isUnusedDryerReservation);

            abort_if(
                $activeBooking?->status->isProcessing()
                    && $previousStatus === MachineStatus::RESERVED
                    && ($newStatus === MachineStatus::COMPLETED
                        || ($newStatus === MachineStatus::AVAILABLE && ! $isUnusedDryerReservation)),
                422,
                'Restart the interrupted cycle before completing or unloading this machine.',
            );

            if ($activeBooking && $activeBooking->intake_status === BookingIntakeStatus::AWAITING_INTAKE) {
                abort(422, 'Receive and weigh the laundry before processing.');
            }

            if (in_array($newStatus, [MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER], true)) {
                $updates = array_merge($updates, [
                    'current_cycle_mode' => null,
                    'current_cycle_started_at' => null,
                    'current_cycle_ends_at' => null,
                    'current_cycle_duration_minutes' => null,
                    'current_customer_name' => null,
                    'current_order_reference' => null,
                    'current_cycle_notes' => null,
                    'paused_at' => null,
                    'paused_remaining_seconds' => null,
                ]);

                if ($activeBooking
                    && in_array($activeBooking->status, [BookingStatus::PENDING, BookingStatus::ASSIGNED, BookingStatus::WASHING, BookingStatus::IN_PROGRESS, BookingStatus::DRYING], true)
                    && ! ($locked->isWasher() && ($activeBooking->status === BookingStatus::DRYING || $activeBooking->service_type === BookingServiceType::DRY))) {
                    $activeBooking = $this->bookingRepo->findForUpdate($activeBooking->id);
                    $assignments = ['slot_status' => BookingSlotStatus::QUEUED_WAITING];

                    foreach (['assigned_machine_id', 'assigned_washer_id', 'assigned_dryer_id'] as $field) {
                        if ($activeBooking->{$field} === $locked->id) {
                            $assignments[$field] = null;
                        }
                    }

                    $this->bookingRepo->update($activeBooking, $assignments);
                    $this->bookingRepo->recordStatusChange(
                        $activeBooking,
                        $actorUserId,
                        $activeBooking->status,
                        $activeBooking->status,
                        'machine_cycle_interrupted',
                        "Machine {$locked->code} unavailable. Waiting for a replacement; restart the interrupted stage.",
                    );
                }
            }

            if ($newStatus === MachineStatus::RUNNING) {
                abort_unless($activeBooking, 422, 'Create or assign a booking to this machine before starting a cycle.');

                $activeBooking = $this->bookingRepo->findForUpdate($activeBooking->id);

                abort_unless($activeBooking->service_mode->isSelfService(), 422, 'Start drop-off cycles from the booking details.');

                $assignedId = $locked->isWasher()
                    ? $activeBooking->assigned_washer_id
                    : $activeBooking->assigned_dryer_id;

                abort_unless(
                    ($assignedId ?? $activeBooking->assigned_machine_id) === $locked->id,
                    422,
                    'This machine is not assigned to the linked booking.',
                );

                $nextStatus = $locked->isWasher() ? BookingStatus::WASHING : BookingStatus::DRYING;
                $sameStage = $activeBooking->status === $nextStatus
                    || ($activeBooking->status === BookingStatus::IN_PROGRESS
                        && ($locked->isWasher() || $activeBooking->service_type === BookingServiceType::DRY));

                if ($sameStage && $locked->status === MachineStatus::RUNNING) {
                    // Retries preserve a valid timer and repair legacy untimed cycles only.
                    $this->cycles->start($locked->id, $activeBooking);

                    return $locked->fresh();
                }

                if (! $sameStage && $locked->isDryer() && $activeBooking->service_type->requiresWasher()) {
                    $washerId = $activeBooking->assigned_washer_id ?? $activeBooking->assigned_machine_id;
                    $washer = $washerId ? $this->machineRepo->findForUpdate($washerId) : null;

                    abort_if(
                        $washer && in_array($washer->status, [MachineStatus::RUNNING, MachineStatus::PAUSED], true),
                        422,
                        'Finish the washer cycle before starting the dryer.',
                    );
                }

                $activeBooking = $this->bookings->updateStatus(
                    $activeBooking,
                    $nextStatus,
                    $notes,
                    $actorUserId,
                    machineId: $locked->id,
                    requireAssignedMachine: true,
                    enforceSelfServiceStages: true,
                );

                $locked->refresh();

                $action = 'machine_cycle_started';
            }

            if ($activeBooking) {
                if ($newStatus === MachineStatus::COMPLETED) {
                    $isFinalCycle = match ($activeBooking->service_type) {
                        BookingServiceType::WASH => $locked->isWasher(),
                        BookingServiceType::DRY => $locked->isDryer(),
                        BookingServiceType::WASH_AND_DRY => $locked->isDryer(),
                        BookingServiceType::WASH_AND_DRY_AND_FOLD => false, // Needs folding phase
                    };

                    // Only advance to READY_FOR_PICKUP if this is truly the final machine cycle
                    if ($isFinalCycle && in_array($activeBooking->status, [BookingStatus::PENDING, BookingStatus::ASSIGNED, BookingStatus::IN_PROGRESS, BookingStatus::WASHING, BookingStatus::DRYING], true)) {
                        $prev = $activeBooking->status;
                        $this->bookingRepo->update($activeBooking, [
                            'status' => BookingStatus::READY_FOR_PICKUP,
                            'completed_at' => now(),
                        ]);
                        $this->bookingRepo->recordStatusChange(
                            $activeBooking,
                            $actorUserId,
                            $prev,
                            BookingStatus::READY_FOR_PICKUP,
                            'machine_cycle_completed',
                            "Machine {$locked->code} finished cycle. Laundry is ready for pickup."
                        );
                    } else {
                        // Intermediate phase completed (e.g. washer finished in wash & dry, or dryer finished in wash, dry & fold)
                        $phaseDesc = $locked->isWasher()
                            ? "Washer {$locked->code} cycle finished. Ready for dryer transfer."
                            : "Dryer {$locked->code} cycle finished. Ready for folding.";

                        $this->bookingRepo->recordStatusChange(
                            $activeBooking,
                            $actorUserId,
                            $activeBooking->status,
                            $activeBooking->status,
                            'machine_cycle_completed',
                            $phaseDesc
                        );
                    }
                } elseif ($newStatus === MachineStatus::AVAILABLE) {
                    if ($releaseReservation) {
                        $activeBooking = $this->bookingRepo->findForUpdate($activeBooking->id);
                        $assignments = ['slot_status' => BookingSlotStatus::QUEUED_WAITING];

                        foreach (['assigned_machine_id', 'assigned_washer_id', 'assigned_dryer_id'] as $field) {
                            if ($activeBooking->{$field} === $locked->id) {
                                $assignments[$field] = null;
                            }
                        }

                        $this->bookingRepo->update($activeBooking, $assignments);
                        $this->bookingRepo->recordStatusChange(
                            $activeBooking,
                            $actorUserId,
                            $activeBooking->status,
                            $activeBooking->status,
                            'machine_reservation_released',
                            "Machine {$locked->code} released. Waiting for machine assignment.",
                        );

                        $action = 'reservation_released';
                    }

                    // Machine unloaded and freed
                    $isFinalPhase = $locked->isDryer() || ! $activeBooking->service_type->requiresDryer();

                    if (! $releaseReservation && $isFinalPhase && $activeBooking->service_mode->isSelfService() && in_array($activeBooking->status, [BookingStatus::IN_PROGRESS, BookingStatus::WASHING, BookingStatus::DRYING, BookingStatus::READY_FOR_PICKUP], true)) {
                        $prev = $activeBooking->status;
                        $this->bookingRepo->update($activeBooking, [
                            'status' => BookingStatus::COMPLETED,
                            'completed_at' => $activeBooking->completed_at ?? now(),
                            'claimed_at' => now(),
                            'payment_status' => 'paid',
                        ]);
                        $this->bookingRepo->recordStatusChange(
                            $activeBooking,
                            $actorUserId,
                            $prev,
                            BookingStatus::COMPLETED,
                            'machine_unloaded_session_completed',
                            "Machine {$locked->code} unloaded. Self-service session finalized."
                        );
                    }
                }
            }

            $this->machineRepo->update($locked, $updates);

            if ($activeBooking && $newStatus !== MachineStatus::RUNNING) {
                BookingStatusUpdated::dispatchAfterCommit($activeBooking, $previousBookingStatus);
            }

            $this->machineLog->create([
                'machine_id' => $locked->id,
                'action' => $action,
                'cycle_mode' => $locked->current_cycle_mode,
                'duration_minutes' => $locked->current_cycle_duration_minutes,
                'previous_status' => $previousStatus->value,
                'new_status' => $newStatus->value,
                'triggered_by_user_id' => $actorUserId,
                'customer_name' => $locked->current_customer_name,
                'order_reference' => $locked->current_order_reference,
                'notes' => $notes ?? $locked->notes,
                'started_at' => $locked->current_cycle_started_at,
                'completed_at' => in_array($newStatus, [MachineStatus::COMPLETED, MachineStatus::AVAILABLE], true) ? now() : null,
            ]);

            if (in_array($newStatus, [MachineStatus::AVAILABLE, MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER], true)) {
                AssignQueuedBookings::dispatch()->afterCommit();
            }

            return $locked->fresh();
        });
    }
}
