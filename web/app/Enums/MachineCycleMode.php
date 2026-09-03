<?php

namespace App\Enums;

enum MachineCycleMode: string
{
    case WASH = 'wash';
    case DRY = 'dry';
    case WASH_AND_DRY = 'wash_and_dry';
    case WASH_AND_DRY_AND_FOLD = 'wash_and_dry_and_fold';

    /**
     * Get user-friendly label for the cycle mode.
     */
    public function label(): string
    {
        return match ($this) {
            self::WASH => 'Wash Only',
            self::DRY => 'Dry Only',
            self::WASH_AND_DRY => 'Wash & Dry Combo',
            self::WASH_AND_DRY_AND_FOLD => 'Wash, Dry & Fold',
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
            self::WASH_AND_DRY => 77,
            self::WASH_AND_DRY_AND_FOLD => 90,
        };
    }
}
