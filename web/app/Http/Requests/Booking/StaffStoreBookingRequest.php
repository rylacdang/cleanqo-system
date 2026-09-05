<?php

namespace App\Http\Requests\Booking;

class StaffStoreBookingRequest extends StoreBookingRequest
{
    /**
     * Authorize booking intake for authenticated staff.
     */
    public function authorize(): bool
    {
        return $this->user()?->isStaff() === true;
    }
}
