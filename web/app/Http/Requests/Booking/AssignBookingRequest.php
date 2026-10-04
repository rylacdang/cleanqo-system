<?php

namespace App\Http\Requests\Booking;

use App\Enums\MachineType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssignBookingRequest extends FormRequest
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
            'assigned_staff_id' => ['nullable', 'integer', 'exists:users,id'],
            'assigned_machine_id' => ['nullable', 'integer', 'exists:machines,id'],
            'assigned_washer_id' => ['nullable', 'integer', Rule::exists('machines', 'id')->where(fn ($query) => $query->where('type', MachineType::WASHER->value))],
            'assigned_dryer_id' => ['nullable', 'integer', Rule::exists('machines', 'id')->where(fn ($query) => $query->where('type', MachineType::DRYER->value))],
        ];
    }
}
