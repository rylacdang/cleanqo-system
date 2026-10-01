<?php

namespace App\Http\Requests\Settings\Api;

use App\Concerns\PasswordValidationRules;
use App\Enums\Role;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class PasswordUpdateRequest extends FormRequest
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
            'current_password' => ['bail', ...$this->currentPasswordRules('sanctum')],
            'password' => $this->passwordRules(),
        ];
    }

    /**
     * Explain why passwordless accounts cannot change their password.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->user()?->password ? [] : [
            'current_password.current_password' => 'This account uses social sign-in. Setting a password is not supported yet.',
        ];
    }
}
