<?php

namespace App\Enums;

enum BookingSlotStatus: string
{
    case SLOT_SECURED = 'slot_secured';
    case QUEUED_WAITING = 'queued_waiting';

    public function label(): string
    {
        return match ($this) {
            self::SLOT_SECURED => 'Slot Secured',
            self::QUEUED_WAITING => 'Waiting in Queue',
        };
    }

    public function badgeClass(): string
    {
        return match ($this) {
            self::SLOT_SECURED => 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40',
            self::QUEUED_WAITING => 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
        };
    }
}
