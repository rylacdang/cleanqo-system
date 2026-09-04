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
