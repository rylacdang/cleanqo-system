<?php

namespace App\Http\Requests\Booking;

use Illuminate\Foundation\Http\FormRequest;

class ClaimBookingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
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
        ];
    }
}
