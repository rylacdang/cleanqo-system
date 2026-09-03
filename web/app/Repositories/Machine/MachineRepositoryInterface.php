<?php

namespace App\Repositories\Machine;

use App\Models\Machine;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface MachineRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Retrieve all machines for real-time monitoring display.
     *
     * @return Collection<int, Machine>
     */
    public function getAllForMonitoring(): Collection;

    /**
     * Get real-time operational status metrics.
     *
     * @return array{
     *     total: int,
     *     available: int,
     *     running: int,
     *     completed: int,
     *     maintenance: int,
     *     out_of_order: int
     * }
     */
    public function getMetrics(): array;

    /**
     * Find a machine with its latest operational logs.
     */
    public function findWithLogs(int $id, int $limit = 20): Machine;

    /**
     * Paginate operational logs for reporting and audit history.
     */
    public function paginateLogs(int $perPage = 15, ?int $machineId = null, ?string $action = null): LengthAwarePaginator;

    /**
     * Automatically update machines whose active timers have expired to completed.
     */
    public function syncExpiredCycles(): void;
}
