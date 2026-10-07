<?php

namespace App\Models;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingQueuePriority;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Observers\BookingObserver;
use App\Policies\BookingPolicy;
use Database\Factories\BookingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property BookingIntakeStatus $intake_status
 * @property BookingStatus $status
 * @property Carbon|null $estimated_pickup_at
 */
#[Fillable([
    'booking_code',
    'customer_id',
    'created_by_user_id',
    'queue_priority',
    'customer_name',
    'customer_phone',
    'assigned_staff_id',
    'assigned_washer_id',
    'assigned_dryer_id',
    'assigned_machine_id',
    'service_mode',
    'service_type',
    'slot_status',
    'status',
    'intake_status',
    'intake_confirmed_at',
    'weight_kg',
    'loads_count',
    'price_per_load',
    'total_amount',
    'payment_status',
    'payment_method',
    'dropped_off_at',
    'estimated_pickup_at',
    'pickup_delayed',
    'pickup_reviewed_at',
    'pickup_reviewed_by_user_id',
    'completed_at',
    'claimed_at',
    'accepted_at',
    'special_notes',
])]
#[UsePolicy(BookingPolicy::class)]
#[ObservedBy([BookingObserver::class])]
class Booking extends Model
{
    /** @use HasFactory<BookingFactory> */
    use HasFactory;

    protected $attributes = [
        'queue_priority' => BookingQueuePriority::REGULAR->value,
    ];

    /**
     * Get attributes casts.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'service_mode' => BookingServiceMode::class,
            'service_type' => BookingServiceType::class,
            'slot_status' => BookingSlotStatus::class,
            'status' => BookingStatus::class,
            'intake_status' => BookingIntakeStatus::class,
            'queue_priority' => BookingQueuePriority::class,
            'intake_confirmed_at' => 'datetime',
            'weight_kg' => 'decimal:2',
            'loads_count' => 'integer',
            'price_per_load' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'dropped_off_at' => 'datetime',
            'estimated_pickup_at' => 'datetime',
            'pickup_delayed' => 'boolean',
            'pickup_reviewed_at' => 'datetime',
            'completed_at' => 'datetime',
            'claimed_at' => 'datetime',
            'accepted_at' => 'datetime',
        ];
    }

    /**
     * Customer user relation (optional).
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    /**
     * Get the customer's review of this booking.
     */
    public function review(): HasOne
    {
        return $this->hasOne(BookingReview::class);
    }

    /**
     * Assigned staff relation.
     */
    public function assignedStaff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_staff_id');
    }

    /**
     * Assigned commercial washer unit relation.
     */
    public function assignedWasher(): BelongsTo
    {
        return $this->belongsTo(Machine::class, 'assigned_washer_id');
    }

    /**
     * Assigned commercial dryer unit relation.
     */
    public function assignedDryer(): BelongsTo
    {
        return $this->belongsTo(Machine::class, 'assigned_dryer_id');
    }

    /**
     * Assigned active machine unit relation (compatible fallback).
     */
    public function assignedMachine(): BelongsTo
    {
        return $this->belongsTo(Machine::class, 'assigned_machine_id');
    }

    public function statusHistory(): HasMany
    {
        return $this->hasMany(BookingStatusHistory::class)->latest('id');
    }

    /**
     * Line items and add-on supplies purchased with this booking.
     */
    public function items(): HasMany
    {
        return $this->hasMany(BookingItem::class);
    }

    /**
     * Determine whether this booking can be cancelled (only while pending).
     */
    public function canBeCancelled(): bool
    {
        return $this->status === BookingStatus::PENDING;
    }

    /**
     * Generate a unique standardized booking reference code: BKG-YYYYMMDD-XXXX
     */
    public static function generateBookingCode(): string
    {
        $datePrefix = Carbon::now()->format('Ymd');
        $random = strtoupper(bin2hex(random_bytes(2)));

        return "BKG-{$datePrefix}-{$random}";
    }
}
