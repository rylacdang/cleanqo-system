<?php

namespace App\Repositories\Loyalty;

use App\Enums\LoyaltyPointTransactionType;
use App\Models\LoyaltyPointTransaction;
use App\Repositories\Base\BaseRepository;

class LoyaltyRepository extends BaseRepository implements LoyaltyRepositoryInterface
{
    public function __construct(LoyaltyPointTransaction $transaction)
    {
        parent::__construct($transaction);
    }

    public function hasAwardForBooking(int $bookingId, LoyaltyPointTransactionType $type = LoyaltyPointTransactionType::BOOKING_COMPLETION): bool
    {
        return $this->query()->where('booking_id', $bookingId)->where('type', $type)->exists();
    }
}
