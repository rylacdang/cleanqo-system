<?php

namespace App\Http\Requests\Booking;

use Illuminate\Foundation\Http\FormRequest;

class ConfirmBookingIntakeRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->isStaff() || $this->user()?->isAdmin();
    }

    /**
     * Validation rules for customer booking intake.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'loyalty_points' => ['prohibited'],
            'queue_priority' => ['prohibited'],
            'created_by_user_id' => ['prohibited'],
            'weight_kg' => ['required', 'numeric', 'min:0.5', 'max:100', 'decimal:0,2'],
            'loads_count' => ['required', 'integer', 'min:1', 'max:20'],
            'items' => ['sometimes', 'array'],
            'items.*.supply_id' => ['required', 'integer', 'distinct', 'exists:supplies,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
        ];
    }

    public function messages(): array
    {
        return [
            'weight_kg.required' => 'Weight must be between 0.5 and 100 kg.',
            'weight_kg.numeric' => 'Weight must be between 0.5 and 100 kg.',
            'weight_kg.min' => 'Weight must be between 0.5 and 100 kg.',
            'weight_kg.max' => 'Weight must be between 0.5 and 100 kg.',
            'weight_kg.decimal' => 'Use up to two decimal places.',
            'loads_count.*' => 'Loads must cover the measured weight and cannot exceed 20.',
        ];
    }
}
