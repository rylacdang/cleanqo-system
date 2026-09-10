<?php

namespace App\Services;

use App\Enums\MachineStatus;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Repositories\Machine\MachineRepositoryInterface;
use Illuminate\Support\Facades\DB;

class MachineService
{
    public function __construct(
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly MachineLog $machineLog
    ) {}

    /**
     * Update machine specifications and metadata.
     */
    public function updateMachine(int $id, array $data): Machine
    {
        /** @var Machine $machine */
        $machine = $this->machineRepo->findOrFail($id);

        return DB::transaction(function () use ($machine, $data) {
            $this->machineRepo->update($machine, $data);

            return $machine->fresh();
        });
    }

    /**
     * Update machine operational status, handle state cleanup, and record audit log.
     */
    public function updateStatus(
        Machine $machine,
        MachineStatus $newStatus,
        ?string $notes = null,
        ?int $actorUserId = null
    ): Machine {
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
