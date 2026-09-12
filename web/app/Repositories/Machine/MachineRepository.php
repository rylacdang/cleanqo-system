<?php

namespace App\Repositories\Machine;

use App\Enums\MachineStatus;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class MachineRepository extends BaseRepository implements MachineRepositoryInterface
{
    public function __construct(
        Machine $machine,
        private readonly MachineLog $machineLog
    ) {
        parent::__construct($machine);
    }

    public function getAllForMonitoring(): Collection
    {
        $this->syncExpiredCycles();

        return $this->query()
            ->with(['latestLog.triggeredBy'])
            ->orderBy('id')
            ->get();
    }

    public function getMetrics(?Collection $machines = null): array
    {
        if ($machines !== null) {
            $counts = $machines
                ->countBy(fn (Machine $machine): string => $machine->status->value);

            return [
                'total' => $machines->count(),
                'available' => (int) ($counts[MachineStatus::AVAILABLE->value] ?? 0),
                'reserved' => (int) ($counts[MachineStatus::RESERVED->value] ?? 0),
                'running' => (int) ($counts[MachineStatus::RUNNING->value] ?? 0),
                'completed' => (int) ($counts[MachineStatus::COMPLETED->value] ?? 0),
                'maintenance' => (int) ($counts[MachineStatus::MAINTENANCE->value] ?? 0),
                'out_of_order' => (int) ($counts[MachineStatus::OUT_OF_ORDER->value] ?? 0),
            ];
        }

        $this->syncExpiredCycles();

        $counts = $this->query()
            ->selectRaw('status, count(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status')
            ->toArray();

        return [
            'total' => (int) $this->query()->count(),
            'available' => (int) ($counts[MachineStatus::AVAILABLE->value] ?? 0),
            'reserved' => (int) ($counts[MachineStatus::RESERVED->value] ?? 0),
            'running' => (int) ($counts[MachineStatus::RUNNING->value] ?? 0),
            'completed' => (int) ($counts[MachineStatus::COMPLETED->value] ?? 0),
            'maintenance' => (int) ($counts[MachineStatus::MAINTENANCE->value] ?? 0),
            'out_of_order' => (int) ($counts[MachineStatus::OUT_OF_ORDER->value] ?? 0),
        ];
    }

    public function findWithLogs(int $id, int $limit = 20): Machine
    {
        /** @var Machine */
        return $this->query()
            ->with(['logs' => fn ($query) => $query->with('triggeredBy')->latest('id')->limit($limit)])
            ->findOrFail($id);
    }

    public function paginateLogs(int $perPage = 15, ?int $machineId = null, ?string $action = null): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        return $this->machineLog->query()
            ->with(['machine', 'triggeredBy'])
            ->when($machineId, fn (Builder $q, int $id) => $q->where('machine_id', $id))
            ->when($action, fn (Builder $q, string $act) => $q->where('action', $act))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function syncExpiredCycles(): void
    {
        DB::transaction(function (): void {
            $completedAt = now();
            $expiredMachines = $this->query()
                ->where('status', MachineStatus::RUNNING->value)
                ->whereNotNull('current_cycle_ends_at')
                ->where('current_cycle_ends_at', '<=', $completedAt)
                ->lockForUpdate()
                ->get();

            if ($expiredMachines->isEmpty()) {
                return;
            }

            $this->query()
                ->whereKey($expiredMachines->modelKeys())
                ->update([
                    'status' => MachineStatus::COMPLETED,
                    'updated_at' => $completedAt,
                ]);

            $this->machineLog->newQuery()->insert($expiredMachines->map(fn (Machine $machine): array => [
                'machine_id' => $machine->id,
                'action' => 'cycle_completed',
                'cycle_mode' => $machine->current_cycle_mode?->value ?? $machine->current_cycle_mode,
                'duration_minutes' => $machine->current_cycle_duration_minutes,
                'previous_status' => MachineStatus::RUNNING->value,
                'new_status' => MachineStatus::COMPLETED->value,
                'customer_name' => $machine->current_customer_name,
                'order_reference' => $machine->current_order_reference,
                'notes' => 'Cycle countdown completed automatically.',
                'started_at' => $machine->current_cycle_started_at,
                'completed_at' => $completedAt,
                'created_at' => $completedAt,
                'updated_at' => $completedAt,
            ])->all());
        });
    }

    public function findForUpdate(int $id): ?Machine
    {
        return $this->query()->lockForUpdate()->find($id);
    }
}
