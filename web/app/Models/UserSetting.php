<?php

namespace App\Models;

use App\Enums\Language;
use App\Enums\Theme;
use Database\Factories\UserSettingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['preferred_language', 'theme', 'timezone'])]
class UserSetting extends Model
{
    /** @use HasFactory<UserSettingFactory> */
    use HasFactory;

    /**
     * The default application preferences.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'preferred_language' => Language::ENGLISH->value,
        'theme' => Theme::SYSTEM->value,
        'timezone' => 'Asia/Manila',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'preferred_language' => Language::class,
            'theme' => Theme::class,
        ];
    }

    /**
     * Get the account that owns these preferences.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
