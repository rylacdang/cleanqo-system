<?php

namespace App\Http\Controllers;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Enums\MachineType;
use App\Http\Requests\Machine\UpdateMachineRequest;
use App\Http\Resources\MachineLogResource;
use App\Http\Resources\MachineResource;
use App\Models\Machine;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Services\MachineService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class MachineController extends Controller
{
    public function __construct(
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly MachineService $machineService
    ) {}

    /**
     * Display real-time machine monitor view.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Machine::class);

        $status = $request->string('status')->toString() ?: null;
        $search = $request->string('search')->toString() ?: null;
        $view = $request->string('view')->toString() ?: null;

        $machines = $this->machineRepo->getAllForMonitoring();
        $metrics = $this->machineRepo->getMetrics($machines);

        return Inertia::render('machines/index', [
            'machines' => MachineResource::collection($machines),
            'metrics' => $metrics,
            'filters' => [
                'status' => $status,
                'search' => $search,
                'view' => $view,
            ],
            'statuses' => array_map(fn (MachineStatus $s) => [
                'value' => $s->value,
                'label' => $s->label(),
                'badge' => $s->badgeClass(),
            ], MachineStatus::cases()),
            'types' => array_map(fn (MachineType $t) => [
                'value' => $t->value,
                'label' => $t->label(),
                'default_position' => $t->defaultPosition(),
                'default_minutes' => $t->defaultDurationMinutes(),
                'default_cycle_mode' => $t->defaultCycleMode()->value,
            ], MachineType::cases()),
            'cycle_modes' => array_map(fn (MachineCycleMode $m) => [
                'value' => $m->value,
                'label' => $m->label(),
                'default_minutes' => $m->defaultDurationMinutes(),
            ], MachineCycleMode::cases()),
        ]);
    }

    /**
     * Display machine operational activity logs.
     */
    public function logs(Request $request): Response
    {
        Gate::authorize('viewLogs', Machine::class);

        $machineId = $request->filled('machine_id') ? (int) $request->input('machine_id') : null;
        $action = $request->string('action')->toString() ?: null;
        $perPage = (int) $request->input('per_page', 15);

        $logs = $this->machineRepo->paginateLogs($perPage, $machineId, $action);

        return Inertia::render('machines/logs', [
            'logs' => MachineLogResource::collection($logs),
            'machines' => $this->machineRepo->getAllForMonitoring()->map(fn ($m) => [
                'id' => $m->id,
                'name' => $m->name,
                'code' => $m->code,
            ]),
            'filters' => [
                'machine_id' => $machineId,
                'action' => $action,
            ],
        ]);
    }

    /**
     * Update machine specifications.
     */
    public function update(UpdateMachineRequest $request, int $id): RedirectResponse
    {
        $machine = $this->machineRepo->find($id);
        Gate::authorize('update', $machine);

        $this->machineService->updateMachine($id, $request->validated());

        Inertia::flash('toast', ['type' => 'success', 'title' => __('Machine Updated'), 'description' => __('Machine specifications have been successfully updated.')]);

        return to_route('machines.index');
    }
}
