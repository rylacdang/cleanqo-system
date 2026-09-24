<?php

namespace App\Enums;

enum BookingStatus: string
{
    case PENDING = 'pending';
    case ASSIGNED = 'assigned';
    case IN_PROGRESS = 'in_progress';
    case WASHING = 'washing';
    case DRYING = 'drying';
    case FOLDING = 'folding';
    case READY_FOR_PICKUP = 'ready_for_pickup';
    case COMPLETED = 'completed';
    case CANCELLED = 'cancelled';

    /**
     * Get user-friendly label.
     */
    public function label(): string
    {
        return match ($this) {
            self::PENDING => 'Pending Queue',
            self::ASSIGNED => 'Assigned',
            self::IN_PROGRESS => 'In Progress',
            self::WASHING => 'Washing',
            self::DRYING => 'Drying',
            self::FOLDING => 'Folding',
            self::READY_FOR_PICKUP => 'Ready for Pickup',
            self::COMPLETED => 'Completed',
            self::CANCELLED => 'Cancelled',
        };
    }

    /**
     * Get CSS badge styling.
     */
    public function badgeClass(): string
    {
        return match ($this) {
            self::PENDING => 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
            self::ASSIGNED => 'bg-blue-50 text-blue-700 border-blue-200/70 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40',
            self::IN_PROGRESS => 'bg-sky-50 text-[#01B5E5] border-sky-200/70 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40',
            self::WASHING => 'bg-cyan-50 text-cyan-700 border-cyan-200/70 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/40',
            self::DRYING => 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
            self::FOLDING => 'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40',
            self::READY_FOR_PICKUP => 'bg-purple-50 text-purple-700 border-purple-200/70 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40',
            self::COMPLETED => 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40',
            self::CANCELLED => 'bg-rose-50 text-rose-700 border-rose-200/70 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40',
        };
    }

    /**
     * Check if booking is in an active processing state.
     */
    public function isProcessing(): bool
    {
        return in_array($this, [self::IN_PROGRESS, self::WASHING, self::DRYING, self::FOLDING], true);
    }
}
