<?php

namespace App\Http\Requests\Booking;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\MachineType;
use App\Rules\PhilippineMobileNumber;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBookingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get validation rules.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'loyalty_points' => ['prohibited'],
            'queue_priority' => ['prohibited'],
            'created_by_user_id' => ['prohibited'],
            'customer_id' => ['nullable', 'integer', 'exists:users,id'],
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', new PhilippineMobileNumber],
            'service_mode' => ['nullable', Rule::enum(BookingServiceMode::class)],
            'service_type' => ['required', Rule::enum(BookingServiceType::class)],
            'weight_kg' => ['required', 'numeric', 'min:0.5', 'max:100'],
            'loads_count' => ['nullable', 'integer', 'min:1', 'max:20'],
            'assigned_machine_id' => ['nullable', 'integer', 'exists:machines,id'],
            'assigned_washer_id' => ['nullable', 'integer', Rule::exists('machines', 'id')->where(fn ($query) => $query->where('type', MachineType::WASHER->value))],
            'assigned_dryer_id' => ['nullable', 'integer', Rule::exists('machines', 'id')->where(fn ($query) => $query->where('type', MachineType::DRYER->value))],
            'assigned_staff_id' => ['nullable', 'integer', 'exists:users,id'],
            'payment_status' => ['nullable', 'string', 'in:unpaid,paid'],
            'payment_method' => ['nullable', 'string', 'in:cash,gcash,unpaid'],
            'estimated_pickup_at' => ['nullable', 'date'],
            'special_notes' => ['nullable', 'string', 'max:1000'],
            'has_available_slot' => ['nullable', 'boolean'],
            'items' => ['nullable', 'array'],
            'items.*.supply_id' => ['required_with:items', 'integer', 'exists:supplies,id'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1', 'max:50'],
        ];
    }
}
