<?php

namespace App\Enums;

enum BookingServiceMode: string
{
    case DROP_OFF = 'drop_off';
    case SELF_SERVICE = 'self_service';

    /**
     * User-friendly label.
     */
    public function label(): string
    {
        return match ($this) {
            self::DROP_OFF => 'Drop-off (Full Service)',
            self::SELF_SERVICE => 'Self-Service (DIY)',
        };
    }

    /**
     * Check if fulfillment is drop-off.
     */
    public function isDropOff(): bool
    {
        return $this === self::DROP_OFF;
    }

    /**
     * Check if fulfillment is self-service.
     */
    public function isSelfService(): bool
    {
        return $this === self::SELF_SERVICE;
    }
}
