<?php

namespace App\Http\Requests\Settings\Api;

use App\Concerns\PasswordValidationRules;
use App\Enums\Role;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ProfileDeleteRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->hasRole(Role::CUSTOMER, Role::STAFF) ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'password' => ['bail', ...$this->currentPasswordRules('sanctum')],
        ];
    }

    /**
     * Explain why passwordless accounts cannot be deleted yet.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->user()?->password ? [] : [
            'password.current_password' => 'This account uses social sign-in. Account deletion requires a local password.',
        ];
    }
}
