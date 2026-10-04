<?php

namespace App\Repositories\Loyalty;

use App\Models\LoyaltyPointTransaction;
use App\Repositories\Base\BaseRepository;

class LoyaltyRepository extends BaseRepository implements LoyaltyRepositoryInterface
{
    public function __construct(LoyaltyPointTransaction $transaction)
    {
        parent::__construct($transaction);
    }

    public function hasAwardForBooking(int $bookingId): bool
    {
        return $this->query()->where('booking_id', $bookingId)->exists();
    }
}
