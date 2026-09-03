<?php

namespace App\Http\Requests\Machine;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateMachineRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:100'],
            'model_number' => ['nullable', 'string', 'max:100'],
            'serial_number' => ['nullable', 'string', 'max:100'],
            'wash_duration_minutes' => ['required', 'integer', 'min:1', 'max:240'],
            'dry_duration_minutes' => ['required', 'integer', 'min:1', 'max:240'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
