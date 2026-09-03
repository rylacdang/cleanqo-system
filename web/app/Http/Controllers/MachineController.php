<?php

namespace App\Http\Controllers;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Http\Requests\Machine\StartCycleRequest;
use App\Http\Requests\Machine\UpdateMachineRequest;
use App\Http\Requests\Machine\UpdateMachineStatusRequest;
use App\Http\Resources\MachineLogResource;
use App\Http\Resources\MachineResource;
use App\Repositories\Machine\MachineRepositoryInterface;
use App\Services\MachineService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MachineController extends Controller
{
    public function __construct(
        private readonly MachineRepositoryInterface $machineRepo,
        private readonly MachineService $machineService
    ) {}

    public function index(Request $request): Response
    {
        $status = $request->string('status')->toString() ?: null;
        $search = $request->string('search')->toString() ?: null;
        $view = $request->string('view')->toString() ?: null;

        $machines = $this->machineRepo->getAllForMonitoring();
        $metrics = $this->machineRepo->getMetrics();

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
            'cycle_modes' => array_map(fn (MachineCycleMode $m) => [
                'value' => $m->value,
                'label' => $m->label(),
                'default_minutes' => $m->defaultDurationMinutes(),
            ], MachineCycleMode::cases()),
        ]);
    }

    public function logs(Request $request): Response
    {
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

    public function update(UpdateMachineRequest $request, int $id): RedirectResponse
    {
        $this->machineService->updateMachine($id, $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Machine Updated'),
            'description' => __('Machine specifications have been successfully updated.'),
        ]);

        return to_route('machines.index');
    }

    public function startCycle(StartCycleRequest $request, int $id): RedirectResponse
    {
        $userId = $request->user()?->id ? (int) $request->user()->id : null;

        $this->machineService->startCycle($id, $request->validated(), $userId);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Cycle Started'),
            'description' => __('The machine cycle has started and timer is now active.'),
        ]);

        return to_route('machines.index');
    }

    public function completeCycle(Request $request, int $id): RedirectResponse
    {
        $userId = $request->user()?->id ? (int) $request->user()->id : null;

        $this->machineService->completeCycle($id, $userId);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Cycle Completed'),
            'description' => __('Machine cycle marked as completed and ready for unloading.'),
        ]);

        return to_route('machines.index');
    }

    public function clearCycle(Request $request, int $id): RedirectResponse
    {
        $userId = $request->user()?->id ? (int) $request->user()->id : null;

        $this->machineService->clearCycle($id, $userId);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Machine Available'),
            'description' => __('Laundry unloaded. The machine is clean and ready for next load.'),
        ]);

        return to_route('machines.index');
    }

    public function updateStatus(UpdateMachineStatusRequest $request, int $id): RedirectResponse
    {
        $userId = $request->user()?->id ? (int) $request->user()->id : null;
        $status = MachineStatus::from($request->string('status')->toString());
        $notes = $request->string('notes')->toString() ?: null;

        $this->machineService->updateStatus($id, $status, $notes, $userId);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Status Updated'),
            'description' => __('Machine operational status updated successfully.'),
        ]);

        return to_route('machines.index');
    }
}
