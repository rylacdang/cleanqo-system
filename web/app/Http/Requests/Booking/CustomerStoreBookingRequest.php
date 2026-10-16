<?php

namespace App\Http\Requests\Booking;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Rules\PhilippineMobileNumber;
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
            'loyalty_points' => ['prohibited'],
            'queue_priority' => ['prohibited'],
            'created_by_user_id' => ['prohibited'],
            'service_type' => ['required', Rule::enum(BookingServiceType::class)],
            'service_mode' => ['nullable', Rule::enum(BookingServiceMode::class)],
            'payment_method' => ['nullable', 'string', 'in:cash,gcash'],
            'special_notes' => ['nullable', 'string', 'max:1000'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', new PhilippineMobileNumber],
            'items' => ['nullable', 'array'],
            'items.*.supply_id' => ['required_with:items', 'integer', 'distinct', 'exists:supplies,id'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1', 'max:50'],
        ];
    }
}
