<?php

namespace App\Enums;

enum BookingServiceType: string
{
    case DROP_OFF = 'drop_off';
    case SELF_SERVICE = 'self_service';

    /**
     * Base price per load (standard up to 8kg).
     */
    public function pricePerLoad(): float
    {
        return match ($this) {
            self::DROP_OFF => 275.00,
            self::SELF_SERVICE => 160.00,
        };
    }

    /**
     * User-friendly label.
     */
    public function label(): string
    {
        return match ($this) {
            self::DROP_OFF => 'Drop-off (Wash, Dry & Fold)',
            self::SELF_SERVICE => 'Self-Service (DIY Wash & Dry)',
        };
    }

    /**
     * Short label.
     */
    public function shortLabel(): string
    {
        return match ($this) {
            self::DROP_OFF => 'Drop-off',
            self::SELF_SERVICE => 'Self-Service',
        };
    }

    /**
     * Badge CSS classes for UI display.
     */
    public function badgeClass(): string
    {
        return match ($this) {
            self::DROP_OFF => 'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40',
            self::SELF_SERVICE => 'bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40',
        };
    }
}
