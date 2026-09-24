<?php

namespace App\Enums;

enum MachineType: string
{
    case WASHER = 'washer';
    case DRYER = 'dryer';

    /**
     * Get user-friendly label for the machine type.
     */
    public function label(): string
    {
        return match ($this) {
            self::WASHER => 'Commercial Washer',
            self::DRYER => 'Commercial Dryer',
        };
    }

    /**
     * Get short label for compact chips/tags.
     */
    public function shortLabel(): string
    {
        return match ($this) {
            self::WASHER => 'Washer',
            self::DRYER => 'Dryer',
        };
    }

    /**
     * Get default physical stack position (top = dryer, bottom = washer).
     */
    public function defaultPosition(): string
    {
        return match ($this) {
            self::WASHER => 'bottom',
            self::DRYER => 'top',
        };
    }

    /**
     * Get standard duration in minutes.
     */
    public function defaultDurationMinutes(): int
    {
        return match ($this) {
            self::WASHER => 37,
            self::DRYER => 40,
        };
    }

    /**
     * Get default cycle mode executed by this machine.
     */
    public function defaultCycleMode(): MachineCycleMode
    {
        return match ($this) {
            self::WASHER => MachineCycleMode::WASH,
            self::DRYER => MachineCycleMode::DRY,
        };
    }

    /**
     * Check if machine is a washer.
     */
    public function isWasher(): bool
    {
        return $this === self::WASHER;
    }

    /**
     * Check if machine is a dryer.
     */
    public function isDryer(): bool
    {
        return $this === self::DRYER;
    }
}
