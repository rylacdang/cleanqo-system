<?php

namespace App\Http\Requests\Booking;

use App\Enums\BookingStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CustomerUpdateBookingStatusRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validation rules for self-service status transitions by customers.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'loyalty_points' => ['prohibited'],
            'queue_priority' => ['prohibited'],
            'created_by_user_id' => ['prohibited'],
            'status' => ['required', Rule::enum(BookingStatus::class)],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
