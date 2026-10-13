<?php

namespace App\Models;

use App\Enums\LoyaltyPointTransactionType;
use App\Policies\BookingReviewPolicy;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['booking_id', 'customer_id', 'rating', 'comment', 'images'])]
#[UsePolicy(BookingReviewPolicy::class)]
class BookingReview extends Model
{
    /**
     * Cast the review rating.
     */
    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'images' => 'array',
        ];
    }

    /**
     * Get the reviewed booking.
     *
     * @return BelongsTo<Booking, $this>
     */
    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    /**
     * Get the customer who wrote the review.
     *
     * @return BelongsTo<User, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    /**
     * Get the recorded reward for this booking review.
     *
     * @return HasOne<LoyaltyPointTransaction, $this>
     */
    public function loyaltyTransaction(): HasOne
    {
        return $this->hasOne(LoyaltyPointTransaction::class, 'booking_id', 'booking_id')
            ->where('type', LoyaltyPointTransactionType::BOOKING_REVIEW);
    }
}
