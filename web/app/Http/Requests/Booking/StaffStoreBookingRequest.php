<?php

namespace App\Http\Requests\Booking;

class StaffStoreBookingRequest extends StoreBookingRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }
}
