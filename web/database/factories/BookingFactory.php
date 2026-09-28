<?php

namespace Database\Factories;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Services\Booking\BookingCalculator;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Booking>
 */
class BookingFactory extends Factory
{
    protected $model = Booking::class;

    public function definition(): array
    {
        $serviceMode = fake()->randomElement([
            BookingServiceMode::DROP_OFF,
            BookingServiceMode::SELF_SERVICE,
        ]);

        $serviceType = $serviceMode === BookingServiceMode::DROP_OFF
            ? fake()->randomElement([
                BookingServiceType::WASH_AND_DRY_AND_FOLD,
                BookingServiceType::WASH_AND_DRY,
                BookingServiceType::WASH,
                BookingServiceType::DRY,
            ])
            : fake()->randomElement([
                BookingServiceType::WASH_AND_DRY,
                BookingServiceType::WASH,
                BookingServiceType::DRY,
            ]);

        $weightKg = fake()->randomFloat(2, 4.0, 16.0);
        $loadsCount = max(1, (int) ceil($weightKg / 8.00));
        $pricePerLoad = $serviceType->pricePerLoad();
        $totalAmount = $loadsCount * $pricePerLoad;

        $droppedOffAt = Carbon::now()->subMinutes(fake()->numberBetween(10, 480));
        $estimatedPickupAt = app(BookingCalculator::class)->calculateEstimatedPickup($serviceType, $serviceMode, $droppedOffAt);

        $status = fake()->randomElement([
            BookingStatus::PENDING,
            BookingStatus::ASSIGNED,
            BookingStatus::IN_PROGRESS,
            BookingStatus::READY_FOR_PICKUP,
            BookingStatus::COMPLETED,
        ]);

        return [
            'booking_code' => Booking::generateBookingCode(),
            'customer_id' => null,
            'customer_name' => fake()->name(),
            'customer_phone' => '+63 9'.fake()->numerify('## ### ####'),
            'assigned_staff_id' => null,
            'assigned_machine_id' => null,
            'service_mode' => $serviceMode,
            'service_type' => $serviceType,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => $status,
            'weight_kg' => $weightKg,
            'loads_count' => $loadsCount,
            'price_per_load' => $pricePerLoad,
            'total_amount' => $totalAmount,
            'payment_status' => $status === BookingStatus::COMPLETED ? 'paid' : fake()->randomElement(['unpaid', 'paid']),
            'payment_method' => fake()->randomElement(['cash', 'gcash']),
            'dropped_off_at' => $droppedOffAt,
            'estimated_pickup_at' => $estimatedPickupAt,
            'completed_at' => in_array($status, [BookingStatus::READY_FOR_PICKUP, BookingStatus::COMPLETED]) ? Carbon::now() : null,
            'claimed_at' => $status === BookingStatus::COMPLETED ? Carbon::now() : null,
            'special_notes' => fake()->optional(0.3)->sentence(),
        ];
    }
}
