<?php

namespace App\Enums;

enum MachineStatus: string
{
    case AVAILABLE = 'available';
    case RESERVED = 'reserved';
    case RUNNING = 'running';
    case PAUSED = 'paused';
    case COMPLETED = 'completed';
    case MAINTENANCE = 'maintenance';
    case OUT_OF_ORDER = 'out_of_order';

    /**
     * Get user-friendly label for the machine status.
     */
    public function label(): string
    {
        return match ($this) {
            self::AVAILABLE => 'Available',
            self::RESERVED => 'Reserved',
            self::RUNNING => 'In Cycle',
            self::PAUSED => 'Paused',
            self::COMPLETED => 'Completed',
            self::MAINTENANCE => 'Under Maintenance',
            self::OUT_OF_ORDER => 'Out of Order',
        };
    }

    /**
     * Get UI badge styling class.
     */
    public function badgeClass(): string
    {
        return match ($this) {
            self::AVAILABLE => 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
            self::RESERVED => 'bg-blue-500/10 text-blue-600 border-blue-500/20',
            self::RUNNING => 'bg-sky-500/10 text-[#01B5E5] border-sky-500/20',
            self::PAUSED => 'bg-orange-500/10 text-orange-600 border-orange-500/20',
            self::COMPLETED => 'bg-amber-500/10 text-amber-600 border-amber-500/20',
            self::MAINTENANCE => 'bg-purple-500/10 text-purple-600 border-purple-500/20',
            self::OUT_OF_ORDER => 'bg-rose-500/10 text-rose-600 border-rose-500/20',
        };
    }
}
