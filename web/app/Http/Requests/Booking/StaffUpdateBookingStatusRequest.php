<?php

namespace App\Http\Requests\Booking;

use App\Enums\BookingStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StaffUpdateBookingStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'loyalty_points' => ['prohibited'],
            'queue_priority' => ['prohibited'],
            'created_by_user_id' => ['prohibited'],
            'status' => ['required', Rule::enum(BookingStatus::class)],
            'notes' => ['nullable', 'string', 'max:500'],
            'machine_id' => ['nullable', 'integer', 'exists:machines,id'],
        ];
    }
}
