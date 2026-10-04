<?php

namespace App\Enums;

enum BookingQueuePriority: int
{
    case ADMIN = 0;
    case LOYALTY = 1;
    case REGULAR = 2;

    /**
     * Get the queue priority label.
     */
    public function label(): string
    {
        return match ($this) {
            self::ADMIN => 'Admin priority',
            self::LOYALTY => 'Loyalty priority',
            self::REGULAR => 'Regular',
        };
    }
}
