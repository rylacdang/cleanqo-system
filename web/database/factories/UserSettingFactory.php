<?php

namespace Database\Factories;

use App\Enums\Language;
use App\Enums\Theme;
use App\Models\User;
use App\Models\UserSetting;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UserSetting>
 */
class UserSettingFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'preferred_language' => Language::ENGLISH,
            'theme' => Theme::SYSTEM,
            'timezone' => 'Asia/Manila',
        ];
    }
}
