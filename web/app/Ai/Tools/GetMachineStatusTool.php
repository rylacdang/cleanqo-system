<?php

namespace App\Ai\Tools;

use App\Enums\MachineStatus;
use App\Models\Machine;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class GetMachineStatusTool implements Tool
{
    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Get current machine bay status and availability. Use this when someone asks about machine availability, which machines are running, or bay status.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        $machines = Machine::query()->orderBy('stack_bay')->orderBy('stack_position')->get([
            'id', 'code', 'name', 'type', 'status', 'stack_bay', 'stack_position',
        ]);

        $summary = [
            'total' => $machines->count(),
            'available' => $machines->where('status', MachineStatus::AVAILABLE)->count(),
            'running' => $machines->where('status', MachineStatus::RUNNING)->count(),
            'completed' => $machines->where('status', MachineStatus::COMPLETED)->count(),
            'needs_unloading' => $machines->where('status', MachineStatus::COMPLETED)->count(),
            'maintenance' => $machines->filter(fn (Machine $m) => in_array($m->status, [MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER], true))->count(),
        ];

        $format = fn (Machine $m) => [
            'code' => $m->code,
            'name' => $m->name,
            'type' => $m->type->value,
            'status' => $m->status->value,
            'status_label' => $m->status->label(),
            'bay' => $m->stack_bay,
        ];

        $availableMachines = $machines->filter(fn (Machine $m) => $m->status === MachineStatus::AVAILABLE)->values();
        $needsUnloading = $machines->filter(fn (Machine $m) => $m->status === MachineStatus::COMPLETED)->values();
        $inUse = $machines->filter(fn (Machine $m) => in_array($m->status, [MachineStatus::RUNNING, MachineStatus::RESERVED], true))->values();
        $down = $machines->filter(fn (Machine $m) => in_array($m->status, [MachineStatus::MAINTENANCE, MachineStatus::OUT_OF_ORDER], true))->values();

        $machineDetails = $machines->map($format)->all();

        return (string) json_encode([
            'summary' => $summary,
            'available_machines' => $availableMachines->map($format)->all(),
            'needs_unloading' => $needsUnloading->map($format)->all(),
            'in_use' => $inUse->map($format)->all(),
            'down' => $down->map($format)->all(),
            'machines' => $machineDetails,
        ]);
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [];
    }
}
