<?php

namespace App\Models;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use Database\Factories\BookingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $booking_code
 * @property int|null $customer_id
 * @property string $customer_name
 * @property string|null $customer_phone
 * @property int|null $assigned_employee_id
 * @property BookingServiceMode $service_mode
 * @property BookingServiceType $service_type
 * @property BookingSlotStatus $slot_status
 * @property BookingStatus $status
 * @property string|float $weight_kg
 * @property int $loads_count
 * @property string|float $price_per_load
 * @property string|float $total_amount
 * @property string $payment_status
 * @property string $payment_method
 * @property Carbon|null $dropped_off_at
 * @property Carbon|null $estimated_pickup_at
 * @property Carbon|null $completed_at
 * @property Carbon|null $claimed_at
 * @property string|null $special_notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'booking_code',
    'customer_id',
    'customer_name',
    'customer_phone',
    'assigned_employee_id',
    'assigned_machine_id',
    'service_mode',
    'service_type',
    'slot_status',
    'status',
    'weight_kg',
    'loads_count',
    'price_per_load',
    'total_amount',
    'payment_status',
    'payment_method',
    'dropped_off_at',
    'estimated_pickup_at',
    'completed_at',
    'claimed_at',
    'special_notes',
])]
class Booking extends Model
{
    /** @use HasFactory<BookingFactory> */
    use HasFactory;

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
            'weight_kg' => 'decimal:2',
            'loads_count' => 'integer',
            'price_per_load' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'dropped_off_at' => 'datetime',
            'estimated_pickup_at' => 'datetime',
            'completed_at' => 'datetime',
            'claimed_at' => 'datetime',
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
     * Assigned employee staff relation.
     */
    public function assignedEmployee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_employee_id');
    }

    /**
     * Assigned machine unit relation.
     */
    public function assignedMachine(): BelongsTo
    {
        return $this->belongsTo(Machine::class, 'assigned_machine_id');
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
