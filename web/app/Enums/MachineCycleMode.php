<?php

namespace App\Enums;

enum MachineCycleMode: string
{
    case WASH = 'wash';
    case DRY = 'dry';

    /**
     * Get user-friendly label for the cycle mode.
     */
    public function label(): string
    {
        return match ($this) {
            self::WASH => 'Wash Cycle',
            self::DRY => 'Tumble Dry',
        };
    }

    /**
     * Get default cycle duration in minutes.
     */
    public function defaultDurationMinutes(): int
    {
        return match ($this) {
            self::WASH => 37,
            self::DRY => 40,
        };
    }
}
