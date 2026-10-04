<?php

namespace App\Enums;

enum LoyaltyPointTransactionType: string
{
    case BOOKING_COMPLETION = 'booking_completion';
    case BOOKING_REVIEW = 'booking_review';
}
