<?php

namespace App\Services;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Repositories\Machine\MachineRepositoryInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MachineService
{
    public function __construct(
        private readonly MachineRepositoryInterface $machineRepo
    ) {}

    /**
     * Update machine specifications and metadata.
     *
     * @param  array{
     *     name?: string,
     *     model_number?: string|null,
     *     serial_number?: string|null,
     *     wash_duration_minutes?: int,
     *     dry_duration_minutes?: int,
     *     notes?: string|null
     * }  $data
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
     * Start a laundry cycle on a machine.
     *
     * @param  array{
     *     cycle_mode: string|MachineCycleMode,
     *     duration_minutes?: int|null,
     *     customer_name?: string|null,
     *     order_reference?: string|null,
     *     notes?: string|null
     * }  $data
     */
    public function startCycle(int $id, array $data, ?int $userId = null): Machine
    {
        /** @var Machine $machine */
        $machine = $this->machineRepo->findOrFail($id);

        if ($machine->status === MachineStatus::MAINTENANCE) {
            throw ValidationException::withMessages([
                'status' => __('Cannot start cycle while machine is under maintenance.'),
            ]);
        }

        if ($machine->status === MachineStatus::OUT_OF_ORDER) {
            throw ValidationException::withMessages([
                'status' => __('Cannot start cycle on an out-of-order machine.'),
            ]);
        }

        $cycleMode = is_string($data['cycle_mode'])
            ? MachineCycleMode::from($data['cycle_mode'])
            : $data['cycle_mode'];

        $duration = $data['duration_minutes'] ?? match ($cycleMode) {
            MachineCycleMode::WASH => $machine->wash_duration_minutes,
            MachineCycleMode::DRY => $machine->dry_duration_minutes,
            MachineCycleMode::WASH_AND_DRY => $machine->wash_duration_minutes + $machine->dry_duration_minutes,
        };

        return DB::transaction(function () use ($machine, $cycleMode, $duration, $data, $userId) {
            $startedAt = now();
            $endsAt = (clone $startedAt)->addMinutes($duration);

            $this->machineRepo->update($machine, [
                'status' => MachineStatus::RUNNING,
                'current_cycle_mode' => $cycleMode,
                'current_cycle_started_at' => $startedAt,
                'current_cycle_ends_at' => $endsAt,
                'current_cycle_duration_minutes' => $duration,
                'current_customer_name' => $data['customer_name'] ?? null,
                'current_order_reference' => $data['order_reference'] ?? null,
                'current_cycle_notes' => $data['notes'] ?? null,
                'total_cycles_count' => $machine->total_cycles_count + 1,
            ]);

            MachineLog::query()->create([
                'machine_id' => $machine->id,
                'action' => 'cycle_started',
                'cycle_mode' => $cycleMode,
                'duration_minutes' => $duration,
                'previous_status' => $machine->status->value,
                'new_status' => MachineStatus::RUNNING->value,
                'triggered_by_user_id' => $userId,
                'customer_name' => $data['customer_name'] ?? null,
                'order_reference' => $data['order_reference'] ?? null,
                'notes' => $data['notes'] ?? null,
                'started_at' => $startedAt,
            ]);

            return $machine->fresh();
        });
    }

    /**
     * Manually mark an active machine cycle as completed.
     */
    public function completeCycle(int $id, ?int $userId = null): Machine
    {
        /** @var Machine $machine */
        $machine = $this->machineRepo->findOrFail($id);

        return DB::transaction(function () use ($machine, $userId) {
            $previousStatus = $machine->status->value;

            $this->machineRepo->update($machine, [
                'status' => MachineStatus::COMPLETED,
            ]);

            MachineLog::query()->create([
                'machine_id' => $machine->id,
                'action' => 'cycle_completed',
                'cycle_mode' => $machine->current_cycle_mode,
                'duration_minutes' => $machine->current_cycle_duration_minutes,
                'previous_status' => $previousStatus,
                'new_status' => MachineStatus::COMPLETED->value,
                'triggered_by_user_id' => $userId,
                'customer_name' => $machine->current_customer_name,
                'order_reference' => $machine->current_order_reference,
                'notes' => 'Cycle manually completed.',
                'started_at' => $machine->current_cycle_started_at,
                'completed_at' => now(),
            ]);

            return $machine->fresh();
        });
    }

    /**
     * Clear / unload laundry from machine and reset to available.
     */
    public function clearCycle(int $id, ?int $userId = null): Machine
    {
        /** @var Machine $machine */
        $machine = $this->machineRepo->findOrFail($id);

        return DB::transaction(function () use ($machine, $userId) {
            $previousStatus = $machine->status->value;

            $this->machineRepo->update($machine, [
                'status' => MachineStatus::AVAILABLE,
                'current_cycle_mode' => null,
                'current_cycle_started_at' => null,
                'current_cycle_ends_at' => null,
                'current_cycle_duration_minutes' => null,
                'current_customer_name' => null,
                'current_order_reference' => null,
                'current_cycle_notes' => null,
            ]);

            MachineLog::query()->create([
                'machine_id' => $machine->id,
                'action' => 'unloaded',
                'previous_status' => $previousStatus,
                'new_status' => MachineStatus::AVAILABLE->value,
                'triggered_by_user_id' => $userId,
                'notes' => 'Laundry unloaded and machine made available.',
            ]);

            return $machine->fresh();
        });
    }

    /**
     * Update machine operational status (e.g. maintenance, out of order, available).
     */
    public function updateStatus(int $id, MachineStatus $newStatus, ?string $notes = null, ?int $userId = null): Machine
    {
        /** @var Machine $machine */
        $machine = $this->machineRepo->findOrFail($id);

        return DB::transaction(function () use ($machine, $newStatus, $notes, $userId) {
            $previousStatus = $machine->status->value;

            $attributes = [
                'status' => $newStatus,
            ];

            if ($newStatus === MachineStatus::MAINTENANCE) {
                $attributes['last_maintenance_at'] = now();
            }

            if ($notes) {
                $attributes['notes'] = $notes;
            }

            $this->machineRepo->update($machine, $attributes);

            MachineLog::query()->create([
                'machine_id' => $machine->id,
                'action' => $newStatus === MachineStatus::MAINTENANCE ? 'maintenance_logged' : 'status_changed',
                'previous_status' => $previousStatus,
                'new_status' => $newStatus->value,
                'triggered_by_user_id' => $userId,
                'notes' => $notes,
            ]);

            return $machine->fresh();
        });
    }
}
