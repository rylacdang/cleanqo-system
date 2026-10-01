<?php

namespace App\Enums;

enum Theme: string
{
    case SYSTEM = 'system';
    case LIGHT = 'light';
    case DARK = 'dark';

    /**
     * Get the theme label.
     */
    public function label(): string
    {
        return match ($this) {
            self::SYSTEM => 'System',
            self::LIGHT => 'Light',
            self::DARK => 'Dark',
        };
    }
}
