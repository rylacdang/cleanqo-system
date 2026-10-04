<?php

namespace App\Repositories\Loyalty;

use App\Repositories\Base\BaseRepositoryInterface;

interface LoyaltyRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Check whether a completed booking has already earned points.
     */
    public function hasAwardForBooking(int $bookingId): bool;
}
