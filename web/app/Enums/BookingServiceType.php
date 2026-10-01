<?php

namespace App\Enums;

enum BookingServiceType: string
{
    case WASH = 'wash';
    case DRY = 'dry';
    case WASH_AND_DRY = 'wash_and_dry';
    case WASH_AND_DRY_AND_FOLD = 'wash_and_dry_and_fold';

    /**
     * Check whether the service needs a washer.
     */
    public function requiresWasher(): bool
    {
        return $this !== self::DRY;
    }

    /**
     * Check whether the service needs a dryer.
     */
    public function requiresDryer(): bool
    {
        return $this !== self::WASH;
    }

    /**
     * Base price per load (standard up to 8kg).
     */
    public function pricePerLoad(): float
    {
        return match ($this) {
            self::WASH => 80.00,
            self::DRY => 80.00,
            self::WASH_AND_DRY => 160.00,
            self::WASH_AND_DRY_AND_FOLD => 275.00,
        };
    }

    /**
     * User-friendly label.
     */
    public function label(): string
    {
        return match ($this) {
            self::WASH => 'Wash Only',
            self::DRY => 'Dry Only',
            self::WASH_AND_DRY => 'Wash & Dry',
            self::WASH_AND_DRY_AND_FOLD => 'Wash, Dry & Fold',
        };
    }

    /**
     * Short label.
     */
    public function shortLabel(): string
    {
        return match ($this) {
            self::WASH => 'Wash',
            self::DRY => 'Dry',
            self::WASH_AND_DRY => 'Wash & Dry',
            self::WASH_AND_DRY_AND_FOLD => 'Wash, Dry & Fold',
        };
    }

    /**
     * Default duration in minutes for machine cycle / workflow buffer.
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

    /**
     * Check if service tier is full drop-off scheduled service.
     */
    public function isDropOff(): bool
    {
        return $this === self::WASH_AND_DRY_AND_FOLD;
    }

    /**
     * Check if service tier is in-store / while-you-wait.
     */
    public function isSelfService(): bool
    {
        return ! $this->isDropOff();
    }

    /**
     * Badge CSS classes for UI display.
     */
    public function badgeClass(): string
    {
        return match ($this) {
            self::WASH => 'bg-cyan-50 text-cyan-700 border-cyan-200/70 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/40',
            self::DRY => 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
            self::WASH_AND_DRY => 'bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40',
            self::WASH_AND_DRY_AND_FOLD => 'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40',
        };
    }
}
