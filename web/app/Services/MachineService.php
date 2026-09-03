<?php

namespace App\Services;

use App\Models\Machine;
use App\Repositories\Machine\MachineRepositoryInterface;
use Illuminate\Support\Facades\DB;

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
}
