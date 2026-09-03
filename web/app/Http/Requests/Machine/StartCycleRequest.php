<?php

namespace App\Http\Requests\Machine;

use App\Enums\MachineCycleMode;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class StartCycleRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'cycle_mode' => ['required', new Enum(MachineCycleMode::class)],
            'duration_minutes' => ['nullable', 'integer', 'min:1', 'max:240'],
            'customer_name' => ['nullable', 'string', 'max:100'],
            'order_reference' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
