<?php

namespace App\Http\Requests\Settings\Api;

use App\Enums\Language;
use App\Enums\Role;
use App\Enums\Theme;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PreferencesUpdateRequest extends FormRequest
{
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
            'preferred_language' => ['required_without_all:theme,timezone', Rule::enum(Language::class)],
            'theme' => ['required_without_all:preferred_language,timezone', Rule::enum(Theme::class)],
            'timezone' => ['required_without_all:preferred_language,theme', 'string', 'max:64', 'timezone'],
        ];
    }
}
