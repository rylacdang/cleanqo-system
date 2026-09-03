<?php

namespace App\Http\Resources;

use App\Models\MachineLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin MachineLog
 */
class MachineLogResource extends JsonResource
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
            'machine_id' => $this->machine_id,
            'machine_name' => $this->machine?->name,
            'machine_code' => $this->machine?->code,
            'action' => $this->action,
            'cycle_mode' => $this->cycle_mode?->value,
            'cycle_mode_label' => $this->cycle_mode?->label(),
            'duration_minutes' => $this->duration_minutes,
            'previous_status' => $this->previous_status,
            'new_status' => $this->new_status,
            'triggered_by' => $this->triggeredBy ? [
                'id' => $this->triggeredBy->id,
                'name' => $this->triggeredBy->name,
            ] : null,
            'customer_name' => $this->customer_name,
            'order_reference' => $this->order_reference,
            'notes' => $this->notes,
            'started_at' => $this->started_at?->toIso8601String(),
            'started_at_formatted' => $this->started_at?->format('M d, Y h:i A'),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'completed_at_formatted' => $this->completed_at?->format('M d, Y h:i A'),
            'created_at' => $this->created_at?->toIso8601String(),
            'created_at_formatted' => $this->created_at?->format('M d, Y h:i A'),
        ];
    }
}
