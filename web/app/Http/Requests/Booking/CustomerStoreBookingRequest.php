<?php

namespace App\Http\Requests\Booking;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\MachineType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CustomerStoreBookingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validation rules for customer booking intake.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'service_type' => ['required', Rule::enum(BookingServiceType::class)],
            'service_mode' => ['nullable', Rule::enum(BookingServiceMode::class)],
            'weight_kg' => ['required', 'numeric', 'min:0.5', 'max:100'],
            'loads_count' => ['nullable', 'integer', 'min:1', 'max:20'],
            'assigned_machine_id' => ['nullable', 'integer', 'exists:machines,id'],
            'assigned_washer_id' => ['nullable', 'integer', Rule::exists('machines', 'id')->where(fn ($query) => $query->where('type', MachineType::WASHER->value))],
            'assigned_dryer_id' => ['nullable', 'integer', Rule::exists('machines', 'id')->where(fn ($query) => $query->where('type', MachineType::DRYER->value))],
            'payment_method' => ['nullable', 'string', 'in:cash,gcash'],
            'special_notes' => ['nullable', 'string', 'max:1000'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:50'],
            'items' => ['nullable', 'array'],
            'items.*.supply_id' => ['required_with:items', 'integer', 'exists:supplies,id'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1', 'max:50'],
        ];
    }
}
