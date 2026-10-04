<?php

namespace App\Repositories\Operation;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Models\OperationInterruption;
use App\Models\OperationStatus;
use Illuminate\Database\Eloquent\Collection;

class OperationRepository implements OperationRepositoryInterface
{
    public function status(bool $lock = false): OperationStatus
    {
        return OperationStatus::query()->when($lock, fn ($query) => $query->lockForUpdate())->findOrFail(1);
    }

    public function update(OperationStatus $state, array $attributes): void
    {
        $state->update($attributes);
    }

    public function recordClosure(int $actorId): void
    {
        OperationInterruption::query()->create(['closed_at' => now(), 'closed_by_user_id' => $actorId]);
    }

    public function recordReopening(int $actorId): void
    {
        OperationInterruption::query()->whereNull('reopened_at')->update(['reopened_at' => now(), 'reopened_by_user_id' => $actorId]);
    }

    public function machinesForUpdate(string $status): Collection
    {
        return Machine::query()->where('status', $status)->orderBy('id')->lockForUpdate()->get();
    }

    public function recordCycleChange(Machine $machine, string $previousStatus, string $action, int $actorId): void
    {
        MachineLog::query()->create([
            'machine_id' => $machine->id,
            'action' => $action,
            'cycle_mode' => $machine->current_cycle_mode,
            'duration_minutes' => $machine->current_cycle_duration_minutes,
            'previous_status' => $previousStatus,
            'new_status' => $machine->status->value,
            'triggered_by_user_id' => $actorId,
            'customer_name' => $machine->current_customer_name,
            'order_reference' => $machine->current_order_reference,
            'started_at' => $machine->current_cycle_started_at,
            'notes' => 'Shop interruption: '.$action.'.',
        ]);
    }

    public function flagDelayedPickups(): void
    {
        Booking::query()->whereNotIn('status', [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED, BookingStatus::CANCELLED])->update([
            'pickup_delayed' => true,
            'pickup_reviewed_at' => null,
            'pickup_reviewed_by_user_id' => null,
        ]);
    }
}
