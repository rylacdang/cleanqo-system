<?php

namespace App\Services;

use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\Machine\MachineRepositoryInterface;
use Illuminate\Support\Facades\DB;

class MachineService
{
    public function __construct(
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly MachineLog $machineLog,
        private readonly BookingRepositoryInterface $bookingRepo
    ) {}

    /**
     * Update machine specifications and metadata.
     */
    public function updateMachine(int $id, array $data): Machine
    {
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
    }

    /**
     * Update machine operational status, handle state cleanup, and record audit log.
     */
    public function updateStatus(Machine $machine, MachineStatus $newStatus, ?string $notes = null, ?int $actorUserId = null): Machine
    {
        return DB::transaction(function () use ($machine, $newStatus, $notes, $actorUserId) {
            $locked = $this->machineRepo->findForUpdate($machine->id) ?? $machine;
            $previousStatus = $locked->status;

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

            if ($activeBooking) {
                if ($newStatus === MachineStatus::COMPLETED) {
                    // Machine finished cycle (waiting to be unloaded) -> booking is ready_for_pickup
                    if (in_array($activeBooking->status, [BookingStatus::PENDING, BookingStatus::ASSIGNED, BookingStatus::IN_PROGRESS], true)) {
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
                            "Machine {$locked->code} cycle finished and is awaiting unload."
                        );
                    }
                } elseif ($newStatus === MachineStatus::AVAILABLE) {
                    // Machine unloaded and freed
                    $isFinalPhase = $locked->isDryer() || ! $activeBooking->assigned_dryer_id || $activeBooking->service_type->value === 'wash';

                    if ($isFinalPhase && $activeBooking->service_mode->isSelfService() && in_array($activeBooking->status, [BookingStatus::IN_PROGRESS, BookingStatus::READY_FOR_PICKUP], true)) {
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
                } elseif ($newStatus === MachineStatus::RUNNING) {
                    // Machine running -> ensure self-service booking is in_progress
                    if ($activeBooking->service_mode->isSelfService() && in_array($activeBooking->status, [BookingStatus::PENDING, BookingStatus::ASSIGNED], true)) {
                        $prev = $activeBooking->status;
                        $this->bookingRepo->update($activeBooking, [
                            'status' => BookingStatus::IN_PROGRESS,
                            'assigned_machine_id' => $locked->id,
                        ]);
                        $this->bookingRepo->recordStatusChange(
                            $activeBooking,
                            $actorUserId,
                            $prev,
                            BookingStatus::IN_PROGRESS,
                            'machine_cycle_started',
                            "Machine {$locked->code} started running self-service cycle."
                        );
                    }
                }
            }

            $this->machineRepo->update($locked, $updates);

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

            return $locked->fresh();
        });
    }
}
