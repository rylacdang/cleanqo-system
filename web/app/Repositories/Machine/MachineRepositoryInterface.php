<?php

namespace App\Repositories\Machine;

use App\Enums\MachineType;
use App\Models\Machine;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface MachineRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get all machines for real-time monitoring.
     */
    public function getAllForMonitoring(): Collection;

    /**
     * Get all commercial washers.
     */
    public function getWashers(): Collection;

    /**
     * Get all commercial dryers.
     */
    public function getDryers(): Collection;

    /**
     * Get current operational status metrics for machines.
     */
    public function getMetrics(?Collection $machines = null): array;

    /**
     * Find a machine with its recent activity logs.
     */
    public function findWithLogs(int $id, int $limit = 20): Machine;

    /**
     * Paginate machine operational activity logs.
     */
    public function paginateLogs(int $perPage = 15, ?int $machineId = null, ?string $action = null): LengthAwarePaginator;

    /**
     * Update machines with expired cycles to completed status.
     */
    public function syncExpiredCycles(): void;

    /**
     * Find and lock a machine while reserving or starting a cycle.
     */
    public function findForUpdate(int $id): ?Machine;

    /**
     * Find and lock the first available machine of the requested type.
     */
    public function findAvailableForUpdate(MachineType $type, ?int $stackBay = null): ?Machine;

    /**
     * Resolve an exact code for a status command.
     */
    public function findByCode(string $code): ?Machine;
}
