<?php

namespace App\Models;

use App\Enums\LoyaltyPointTransactionType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['customer_id', 'booking_id', 'points', 'actor_user_id', 'type'])]
class LoyaltyPointTransaction extends Model
{
    /**
     * Get the attributes that should be cast.
     */
    protected function casts(): array
    {
        return [
            'points' => 'integer',
            'type' => LoyaltyPointTransactionType::class,
        ];
    }

    /**
     * Get the customer who earned the points.
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    /**
     * Get the completed booking credited by this transaction.
     */
    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}
