<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\MachineStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Machine\UpdateMachineStatusRequest;
use App\Http\Resources\MachineResource;
use App\Models\Machine;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Services\MachineService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class MachineController extends Controller
{
    public function __construct(
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly MachineService $machineService
    ) {}

    /**
     * Retrieve all machines with live metrics for monitoring.
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Machine::class);

        $machines = $this->machineRepo->getAllForMonitoring();
        $metrics = $this->machineRepo->getMetrics($machines);

        return $this->successResponse([
            'machines' => MachineResource::collection($machines),
            'metrics' => $metrics,
        ], 'Machines retrieved successfully.');
    }

    /**
     * Retrieve a specific machine's live monitoring details.
     */
    public function show(Machine $machine): JsonResponse
    {
        Gate::authorize('view', $machine);

        return $this->successResponse(
            new MachineResource($machine),
            'Machine details retrieved.'
        );
    }

    /**
     * Update machine operational status.
     */
    public function updateStatus(UpdateMachineStatusRequest $request, Machine $machine): JsonResponse
    {
        Gate::authorize('updateStatus', $machine);

        $newStatus = MachineStatus::from($request->string('status')->toString());
        $notes = $request->filled('notes') ? $request->string('notes')->toString() : null;

        $updatedMachine = $this->machineService->updateStatus(
            $machine,
            $newStatus,
            $notes,
            (int) $request->user()->id
        );

        return $this->successResponse(
            new MachineResource($updatedMachine),
            'Machine status updated successfully.'
        );
    }
}
