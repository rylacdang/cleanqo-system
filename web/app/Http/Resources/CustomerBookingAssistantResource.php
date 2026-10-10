<?php

namespace App\Http\Resources;

use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Booking
 */
class CustomerBookingAssistantResource extends JsonResource
{
    /**
     * Attach read-only queue data without persisting it on the booking.
     *
     * @param  array{position: int, bookings_ahead: int, waiting_for: list<string>, priority_label: string}|null  $queue
     */
    public function __construct(Booking $booking, private readonly ?array $queue = null)
    {
        parent::__construct($booking);
    }

    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'booking_code' => $this->booking_code,
            'status' => $this->status->label(),
            'status_value' => $this->status->value,
            'service_type' => $this->service_type->label(),
            'service_mode' => $this->service_mode->label(),
            'intake_status' => $this->intake_status->value,
            'slot_status' => $this->slot_status->value,
            'estimated_pickup_at' => $this->estimated_pickup_at?->toIso8601String(),
            'weight_kg' => $this->weight_kg === null ? null : (float) $this->weight_kg,
            'total_amount' => $this->total_amount === null ? null : 'P'.number_format((float) $this->total_amount, 2),
            'staff' => $this->assignedStaff?->name ?? 'Not yet assigned',
            'washer' => $this->assignedWasher?->code,
            'dryer' => $this->assignedDryer?->code,
            'created_at' => $this->created_at?->diffForHumans(),
            'queue' => $this->queue,
        ];
    }
}
