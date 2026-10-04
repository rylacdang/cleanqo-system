<?php

namespace App\Repositories\Loyalty;

use App\Enums\LoyaltyPointTransactionType;
use App\Repositories\Base\BaseRepositoryInterface;

interface LoyaltyRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Check whether a booking has already earned this reward.
     */
    public function hasAwardForBooking(int $bookingId, LoyaltyPointTransactionType $type = LoyaltyPointTransactionType::BOOKING_COMPLETION): bool;
}
