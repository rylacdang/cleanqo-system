<?php

namespace App\Http\Requests\Booking;

use Illuminate\Foundation\Http\FormRequest;

class AssignBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'assigned_staff_id' => ['nullable', 'integer', 'exists:users,id'],
            'assigned_machine_id' => ['nullable', 'integer', 'exists:machines,id'],
            'assigned_washer_id' => ['nullable', 'integer', 'exists:machines,id'],
            'assigned_dryer_id' => ['nullable', 'integer', 'exists:machines,id'],
        ];
    }
}
