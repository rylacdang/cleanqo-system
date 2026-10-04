<?php

namespace App\Repositories\Operation;

use App\Models\Machine;
use App\Models\OperationStatus;
use Illuminate\Database\Eloquent\Collection;

interface OperationRepositoryInterface
{
    /**
     * Read the singleton shop status, locking it before operational writes when requested.
     */
    public function status(bool $lock = false): OperationStatus;

    /**
     * Persist the latest shop status.
     */
    public function update(OperationStatus $state, array $attributes): void;

    /**
     * Record the beginning of an interruption.
     */
    public function recordClosure(int $actorId): void;

    /**
     * Record when the current interruption ended.
     */
    public function recordReopening(int $actorId): void;

    /**
     * Lock machines in a stable order for pause or resume.
     */
    public function machinesForUpdate(string $status): Collection;

    /**
     * Record a paused or resumed cycle without counting another cycle.
     */
    public function recordCycleChange(Machine $machine, string $previousStatus, string $action, int $actorId): void;

    /**
     * Flag unfinished bookings for staff to review pickup estimates.
     */
    public function flagDelayedPickups(): void;
}
