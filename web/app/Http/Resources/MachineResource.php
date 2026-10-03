<?php

namespace App\Http\Resources;

use App\Enums\MachineStatus;
use App\Models\Machine;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Machine
 */
class MachineResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'status' => $this->status->value,
            'status_label' => $this->status->label(),
            'status_badge' => $this->status->badgeClass(),
            'capacity_kg' => (float) $this->capacity_kg,
            'capacity_formatted' => number_format((float) $this->capacity_kg, 1).' kg',
            'type' => $this->type?->value,
            'type_label' => $this->type?->label(),
            'stack_bay' => (int) $this->stack_bay,
            'stack_position' => $this->stack_position,
            'duration_minutes' => $this->duration_minutes,
            'model_number' => $this->model_number,
            'serial_number' => $this->serial_number,
            'wash_duration_minutes' => $this->wash_duration_minutes,
            'dry_duration_minutes' => $this->dry_duration_minutes,
            'current_customer_name' => $this->current_customer_name,
            'current_order_reference' => $this->current_order_reference,
            'current_cycle' => $this->current_cycle_mode ? [
                'mode' => $this->current_cycle_mode->value,
                'mode_label' => $this->current_cycle_mode->label(),
                'customer_name' => $this->current_customer_name,
                'order_reference' => $this->current_order_reference,
                'notes' => $this->current_cycle_notes,
                'started_at' => $this->current_cycle_started_at?->toIso8601String(),
                'started_at_formatted' => $this->current_cycle_started_at?->format('h:i A'),
                'ends_at' => $this->current_cycle_ends_at?->toIso8601String(),
                'ends_at_formatted' => $this->current_cycle_ends_at?->format('h:i A'),
                'duration_minutes' => $this->current_cycle_duration_minutes,
                'is_paused' => $this->status === MachineStatus::PAUSED,
                'paused_at' => $this->paused_at?->toISOString(),
                'remaining_seconds' => $this->remaining_seconds,
                'remaining_minutes' => $this->remaining_minutes,
                'remaining_formatted' => $this->remaining_formatted,
                'progress_percentage' => $this->progress_percentage,
            ] : null,
            'total_cycles_count' => $this->total_cycles_count,
            'last_maintenance_at' => $this->last_maintenance_at?->toIso8601String(),
            'last_maintenance_formatted' => $this->last_maintenance_at?->format('M d, Y'),
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
