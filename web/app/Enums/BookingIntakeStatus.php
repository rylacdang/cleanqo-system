<?php

namespace App\Enums;

enum BookingIntakeStatus: string
{
    case AWAITING_INTAKE = 'awaiting_intake';
    case CONFIRMED = 'confirmed';
}
