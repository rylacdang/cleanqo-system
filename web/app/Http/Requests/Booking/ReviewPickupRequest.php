<?php

namespace App\Http\Requests\Booking;

use Illuminate\Foundation\Http\FormRequest;

class ReviewPickupRequest extends FormRequest
{
    /**
     * Only staff and admins may review an accessible booking.
     */
    public function authorize(): bool
    {
        return $this->user()->can('reviewPickup', $this->route('booking'));
    }

    /**
     * Accept a revised estimate or confirmation of the current estimate.
     *
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'loyalty_points' => ['prohibited'],
            'queue_priority' => ['prohibited'],
            'created_by_user_id' => ['prohibited'],
            'estimated_pickup_at' => ['nullable', 'date', 'after_or_equal:now'],
        ];
    }
}
