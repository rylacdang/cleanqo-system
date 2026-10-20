<?php

namespace App\Http\Resources;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingStatus;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Booking
 */
class BookingResource extends JsonResource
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
            'customer_id' => $this->customer_id,
            'customer_name' => $this->customer_name,
            'customer_phone' => $this->customer_phone,
            'customer_loyalty_points' => $this->whenLoaded('customer', fn () => $this->customer?->loyalty_points),
            'assigned_staff_id' => $this->assigned_staff_id,
            'assigned_staff' => $this->whenLoaded('assignedStaff', fn () => $this->assignedStaff ? [
                'id' => $this->assignedStaff->id,
                'name' => $this->assignedStaff->name,
                'email' => $this->assignedStaff->email,
                'phone' => $this->assignedStaff->relationLoaded('profile') ? $this->assignedStaff->profile?->phone : null,
            ] : null, null),
            'assigned_machine_id' => $this->assigned_machine_id,
            'assigned_machine' => $this->whenLoaded('assignedMachine', fn () => $this->assignedMachine ? [
                'id' => $this->assignedMachine->id,
                'name' => $this->assignedMachine->name,
                'code' => $this->assignedMachine->code,
                'status' => $this->assignedMachine->status->value,
            ] : null, null),
            'assigned_washer_id' => $this->assigned_washer_id,
            'assigned_washer' => $this->whenLoaded('assignedWasher', fn () => $this->assignedWasher ? [
                'id' => $this->assignedWasher->id,
                'name' => $this->assignedWasher->name,
                'code' => $this->assignedWasher->code,
                'status' => $this->assignedWasher->status->value,
            ] : null, null),
            'assigned_dryer_id' => $this->assigned_dryer_id,
            'assigned_dryer' => $this->whenLoaded('assignedDryer', fn () => $this->assignedDryer ? [
                'id' => $this->assignedDryer->id,
                'name' => $this->assignedDryer->name,
                'code' => $this->assignedDryer->code,
                'status' => $this->assignedDryer->status->value,
            ] : null, null),
            'service_mode' => $this->service_mode->value,
            'service_mode_label' => $this->service_mode->label(),
            'is_drop_off' => $this->service_mode->isDropOff(),
            'is_self_service' => $this->service_mode->isSelfService(),
            'service_type' => $this->service_type->value,
            'service_type_label' => $this->service_type->label(),
            'service_type_short' => $this->service_type->shortLabel(),
            'service_type_badge' => $this->service_type->badgeClass(),
            'slot_status' => $this->slot_status->value,
            'slot_status_label' => $this->intake_status === BookingIntakeStatus::AWAITING_INTAKE ? 'Awaiting weighing' : $this->slot_status->label(),
            'slot_status_badge' => $this->slot_status->badgeClass(),
            'status' => $this->status->value,
            'status_label' => $this->intake_status === BookingIntakeStatus::AWAITING_INTAKE && $this->status === BookingStatus::PENDING ? 'Awaiting weighing' : $this->status->label(),
            'status_badge' => $this->status->badgeClass(),
            'can_cancel' => $this->canBeCancelled(),
            'intake_status' => $this->intake_status->value,
            'intake_confirmed_at' => $this->intake_confirmed_at?->toISOString(),
            'weight_kg' => $this->weight_kg === null ? null : (float) $this->weight_kg,
            'loads_count' => $this->loads_count,
            'price_per_load' => (float) $this->price_per_load,
            'total_amount' => $this->total_amount === null ? null : (float) $this->total_amount,
            'payment_status' => $this->payment_status,
            'payment_method' => $this->payment_method,
            'dropped_off_at' => $this->dropped_off_at?->toISOString(),
            'dropped_off_formatted' => $this->dropped_off_at?->format('M j, Y g:i A'),
            'pickup_delayed' => $this->pickup_delayed,
            'pickup_delay_note' => $this->pickup_delayed ? 'Pickup may be delayed. Staff will review the estimate after reopening.' : null,
            'pickup_reviewed_at' => $this->pickup_reviewed_at?->toISOString(),
            'estimated_pickup_at' => $this->estimated_pickup_at?->toISOString(),
            'estimated_pickup_formatted' => $this->estimated_pickup_at?->format('M j, Y g:i A'),
            'estimated_pickup_human' => $this->estimated_pickup_at?->diffForHumans(),
            'completed_at' => $this->completed_at?->toISOString(),
            'completed_formatted' => $this->completed_at?->format('M j, Y g:i A'),
            'claimed_at' => $this->claimed_at?->toISOString(),
            'accepted_at' => $this->accepted_at?->toISOString(),
            'status_history' => $this->whenLoaded('statusHistory', fn () => $this->statusHistory->map(fn ($history) => [
                'id' => $history->id,
                'previous_status' => $history->previous_status,
                'previous_status_label' => $history->previous_status ? (BookingStatus::tryFrom($history->previous_status)?->label() ?? ucfirst(str_replace('_', ' ', $history->previous_status))) : null,
                'previous_status_badge' => $history->previous_status ? (BookingStatus::tryFrom($history->previous_status)?->badgeClass() ?? '') : null,
                'new_status' => $history->new_status,
                'new_status_label' => BookingStatus::tryFrom($history->new_status)?->label() ?? ucfirst(str_replace('_', ' ', $history->new_status)),
                'new_status_badge' => BookingStatus::tryFrom($history->new_status)?->badgeClass() ?? '',
                'action' => $history->action === 'created' && $history->actor?->isStaff()
                    ? 'staff_created'
                    : $history->action,
                'action_label' => match ($history->action) {
                    'created' => ($history->actor?->isStaff() || ! $this->customer_id) ? 'Walk-in Intake by Staff' : 'Online Booking Received',
                    'staff_created' => 'Walk-in Intake by Staff',
                    'staff_claimed' => 'Claimed by Staff',
                    'intake_confirmed' => 'Laundry received',
                    'intake_corrected' => 'Intake corrected',
                    'admin_assignment' => 'Assigned by Manager',
                    'status_updated' => 'Status Advanced',
                    default => ucfirst(str_replace('_', ' ', $history->action)),
                },
                'notes' => $history->notes,
                'actor' => $history->actor ? [
                    'id' => $history->actor->id,
                    'name' => $history->actor->name,
                ] : null,
                'created_at' => $history->created_at?->toISOString(),
                'created_at_formatted' => $history->created_at?->format('M j, Y g:i A'),
                'created_at_human' => $history->created_at?->diffForHumans(),
            ])),
            'special_notes' => $this->special_notes,
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item) => [
                'id' => $item->id,
                'supply_id' => $item->supply_id,
                'supply_name' => $item->supply_name,
                'quantity' => $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'subtotal' => (float) $item->subtotal,
            ])),
            'supplies_total' => $this->whenLoaded('items', fn () => (float) $this->items->sum('subtotal'), 0.0),
            'created_at' => $this->created_at?->toISOString(),
            'created_at_formatted' => $this->created_at?->format('M j, Y g:i A'),
        ];
    }
}
