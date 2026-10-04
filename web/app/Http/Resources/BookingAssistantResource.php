<?php

namespace App\Http\Resources;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Models\Booking;
use App\Models\BookingItem;
use App\Models\Machine;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Booking
 */
class BookingAssistantResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'booking_code' => $this->booking_code,
            'review' => $this->whenLoaded('review', fn () => $this->review ? new BookingReviewResource($this->review) : null),
            'can_review' => $request->user()?->isCustomer() === true
                && $request->user()->id === $this->customer_id
                && $this->status === BookingStatus::COMPLETED
                && $this->payment_status === 'paid'
                && $this->relationLoaded('review')
                && $this->review === null,
            'queue_priority' => $this->queue_priority->value,
            'queue_priority_label' => $this->queue_priority->label(),
            'status' => $this->intake_status === BookingIntakeStatus::AWAITING_INTAKE ? 'Awaiting weighing' : $this->status->label(),
            'status_value' => $this->status->value,
            'service_type' => $this->service_type->label(),
            'service_mode' => $this->service_mode->label(),
            'intake_status' => $this->intake_status->value,
            'slot_status' => $this->slot_status->label(),
            'weight_kg' => $this->weight_kg === null ? null : (float) $this->weight_kg,
            'loads_count' => $this->loads_count,
            'total_amount' => $this->total_amount === null ? null : 'P'.number_format((float) $this->total_amount, 2),
            'payment_status' => $this->payment_status,
            'payment_method' => $this->payment_method,
            'customer' => [
                'name' => $this->customer_name ?: $this->customer?->name,
                'phone' => $this->customer?->profile?->phone ?? $this->customer_phone,
            ],
            'staff' => $this->assignedStaff?->name ?? 'Unassigned',
            'washer' => $this->assignedWasher?->code,
            'dryer' => $this->assignedDryer?->code,
            'machines' => collect([$this->assignedWasher, $this->assignedDryer, $this->assignedMachine])
                ->filter()->unique('id')->map(fn (Machine $machine) => [
                    'code' => $machine->code,
                    'bay' => $machine->stack_bay,
                    'status' => $machine->status->label(),
                    'remaining_seconds' => $machine->current_order_reference === $this->booking_code ? $machine->remaining_seconds : null,
                    'cycle_ends_at' => $machine->status !== MachineStatus::PAUSED && $machine->current_order_reference === $this->booking_code
                        ? $machine->current_cycle_ends_at?->toIso8601String() : null,
                ])->values()->all(),
            'pickup_delayed' => $this->pickup_delayed,
            'pickup_delay_note' => $this->pickup_delayed ? 'Pickup may be delayed. Staff will review the estimate after reopening.' : null,
            'pickup_reviewed_at' => $this->pickup_reviewed_at?->toISOString(),
            'estimated_pickup_at' => $this->estimated_pickup_at?->toIso8601String(),
            'special_notes' => $this->special_notes,
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn (BookingItem $item) => [
                'supply' => $item->supply?->name,
                'quantity' => $item->quantity,
                'subtotal' => 'P'.number_format((float) $item->subtotal, 2),
            ])->all()),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
