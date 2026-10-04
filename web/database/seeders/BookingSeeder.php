<?php

namespace Database\Seeders;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingQueuePriority;
use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Models\Machine;
use App\Models\User;
use App\Services\Booking\BookingCalculator;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class BookingSeeder extends Seeder
{
    /**
     * Seed a registered drop-off and a walk-in self-service booking.
     */
    public function run(BookingCalculator $bookingCalculator): void
    {
        BookingStatusHistory::query()->delete();
        Booking::query()->delete();

        $staffMember = User::query()->where('email', 'staff@cleanqo.com')->firstOrFail();
        $customer = User::query()->where('email', 'customer@cleanqo.com')->firstOrFail();
        $selfServiceWasher = Machine::query()->where('code', 'W-01')->firstOrFail();
        $selfServiceDryer = Machine::query()->where('code', 'D-01')->firstOrFail();
        $dropOffWasher = Machine::query()->where('code', 'W-04')->firstOrFail();
        $dropOffDryer = Machine::query()->where('code', 'D-04')->firstOrFail();
        $dateCode = Carbon::now()->format('Ymd');

        $dropOff = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1004",
            'customer_id' => $customer->id,
            'created_by_user_id' => $staffMember->id,
            'queue_priority' => BookingQueuePriority::LOYALTY,
            'customer_name' => $customer->name,
            'customer_phone' => '+63 917 999 1234',
            'assigned_staff_id' => $staffMember->id,
            'assigned_machine_id' => $dropOffWasher->id,
            'assigned_washer_id' => $dropOffWasher->id,
            'assigned_dryer_id' => $dropOffDryer->id,
            'service_mode' => BookingServiceMode::DROP_OFF,
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::ASSIGNED,
            'intake_status' => BookingIntakeStatus::CONFIRMED,
            'intake_confirmed_at' => Carbon::now()->subMinutes(40),
            'weight_kg' => 15.00,
            'loads_count' => 2,
            'price_per_load' => 275.00,
            'total_amount' => 550.00,
            'payment_status' => 'paid',
            'payment_method' => 'gcash',
            'dropped_off_at' => Carbon::now()->subMinutes(40),
            'accepted_at' => Carbon::now()->subMinutes(35),
            'estimated_pickup_at' => $bookingCalculator->calculateEstimatedPickup(BookingServiceType::WASH_AND_DRY_AND_FOLD, BookingServiceMode::DROP_OFF, Carbon::now()->subMinutes(40)),
            'special_notes' => '2 bags: Whites and Colors.',
        ]);

        $selfService = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1001",
            'customer_id' => null,
            'created_by_user_id' => $staffMember->id,
            'queue_priority' => BookingQueuePriority::REGULAR,
            'customer_name' => 'Michael Reyes',
            'customer_phone' => '+63 905 321 4478',
            'assigned_staff_id' => null,
            'assigned_machine_id' => $selfServiceWasher->id,
            'assigned_washer_id' => $selfServiceWasher->id,
            'assigned_dryer_id' => $selfServiceDryer->id,
            'service_mode' => BookingServiceMode::SELF_SERVICE,
            'service_type' => BookingServiceType::WASH_AND_DRY,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::IN_PROGRESS,
            'intake_status' => BookingIntakeStatus::CONFIRMED,
            'intake_confirmed_at' => Carbon::now()->subMinutes(20),
            'weight_kg' => 8.00,
            'loads_count' => 1,
            'price_per_load' => 160.00,
            'total_amount' => 160.00,
            'payment_status' => 'paid',
            'payment_method' => 'gcash',
            'dropped_off_at' => Carbon::now()->subMinutes(20),
            'estimated_pickup_at' => Carbon::now()->addMinutes(17),
            'special_notes' => 'Combo wash in Bay 1 Washer (W-01); Dryer (D-01) reserved for dry phase.',
        ]);

        BookingStatusHistory::create([
            'booking_id' => $dropOff->id,
            'actor_id' => $staffMember->id,
            'previous_status' => null,
            'new_status' => BookingStatus::ASSIGNED->value,
            'action' => 'created',
            'notes' => 'Registered customer drop-off received and assigned to staff.',
            'created_at' => Carbon::now()->subMinutes(40),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $selfService->id,
            'actor_id' => $staffMember->id,
            'previous_status' => null,
            'new_status' => BookingStatus::IN_PROGRESS->value,
            'action' => 'created',
            'notes' => 'Walk-in self-service wash in progress; dryer reserved for the dry phase.',
            'created_at' => Carbon::now()->subMinutes(20),
        ]);
    }
}
