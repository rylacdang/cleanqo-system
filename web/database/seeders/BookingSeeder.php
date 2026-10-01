<?php

namespace Database\Seeders;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\Role;
use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Models\Machine;
use App\Models\User;
use App\Services\Booking\BookingCalculator;
use App\Services\BookingService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class BookingSeeder extends Seeder
{
    public function run(): void
    {
        // Clean existing bookings and status histories to prevent duplicate seeds
        BookingStatusHistory::query()->delete();
        Booking::query()->delete();

        $staff = User::where('role', Role::STAFF)->get();
        $customers = User::where('role', Role::CUSTOMER)->get();
        $machines = Machine::all();

        $staffMember = $staff->first();
        $c01 = $customers->first();
        $dateCode = Carbon::now()->format('Ymd');

        $w01 = $machines->firstWhere('code', 'W-01');
        $d01 = $machines->firstWhere('code', 'D-01');
        $w02 = $machines->firstWhere('code', 'W-02');
        $d02 = $machines->firstWhere('code', 'D-02');
        $w03 = $machines->firstWhere('code', 'W-03');
        $d03 = $machines->firstWhere('code', 'D-03');
        $w04 = $machines->firstWhere('code', 'W-04');
        $d04 = $machines->firstWhere('code', 'D-04');
        $w05 = $machines->firstWhere('code', 'W-05');
        $d05 = $machines->firstWhere('code', 'D-05');

        $bookingService = app(BookingService::class);
        $bookingCalculator = app(BookingCalculator::class);

        // 1. In Progress Booking -> Bay 1 Washer W-01 (Wash & Dry Combo - Self-Service, Customer Operated)
        $b01 = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1001",
            'customer_id' => null,
            'customer_name' => 'Michael Reyes',
            'customer_phone' => '+63 905 321 4478',
            'assigned_staff_id' => null, // Self-service: No staff handler
            'assigned_machine_id' => $w01?->id,
            'assigned_washer_id' => $w01?->id,
            'assigned_dryer_id' => $d01?->id,
            'service_mode' => BookingServiceMode::SELF_SERVICE,
            'service_type' => BookingServiceType::WASH_AND_DRY,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::IN_PROGRESS,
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
            'booking_id' => $b01->id,
            'actor_id' => null,
            'previous_status' => null,
            'new_status' => BookingStatus::IN_PROGRESS->value,
            'action' => 'created',
            'notes' => 'Customer started self-service combo wash at Bay 1 Washer (W-01).',
            'created_at' => Carbon::now()->subMinutes(20),
        ]);

        // 2. In Progress Booking -> Bay 2 Washer W-02 (Wash Only - Self-Service, Customer Operated)
        $b02 = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1002",
            'customer_id' => null,
            'customer_name' => 'Sarah Jenkins',
            'customer_phone' => '+63 928 554 9912',
            'assigned_staff_id' => null, // Self-service: No staff handler
            'assigned_machine_id' => $w02?->id,
            'assigned_washer_id' => $w02?->id,
            'assigned_dryer_id' => null,
            'service_mode' => BookingServiceMode::SELF_SERVICE,
            'service_type' => BookingServiceType::WASH,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::IN_PROGRESS,
            'weight_kg' => 7.50,
            'loads_count' => 1,
            'price_per_load' => 80.00,
            'total_amount' => 80.00,
            'payment_status' => 'paid',
            'payment_method' => 'gcash',
            'dropped_off_at' => Carbon::now()->subMinutes(15),
            'estimated_pickup_at' => Carbon::now()->addMinutes(22),
            'special_notes' => 'Self-service quick wash cycle.',
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b02->id,
            'actor_id' => null,
            'previous_status' => null,
            'new_status' => BookingStatus::IN_PROGRESS->value,
            'action' => 'created',
            'notes' => 'Customer initiated quick wash cycle at Bay 2 Washer (W-02).',
            'created_at' => Carbon::now()->subMinutes(15),
        ]);

        // 3. In Progress Booking -> Bay 3 Dryer D-03 (Dry Only - Self-Service, Customer Operated)
        $b03 = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1003",
            'customer_id' => $c01?->id,
            'customer_name' => 'Juan Dela Cruz',
            'customer_phone' => '+63 917 842 1093',
            'assigned_staff_id' => null, // Self-service: No staff handler
            'assigned_machine_id' => $d03?->id,
            'assigned_washer_id' => null,
            'assigned_dryer_id' => $d03?->id,
            'service_mode' => BookingServiceMode::SELF_SERVICE,
            'service_type' => BookingServiceType::DRY,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::IN_PROGRESS,
            'weight_kg' => 8.00,
            'loads_count' => 1,
            'price_per_load' => 80.00,
            'total_amount' => 80.00,
            'payment_status' => 'paid',
            'payment_method' => 'cash',
            'dropped_off_at' => Carbon::now()->subMinutes(30),
            'estimated_pickup_at' => Carbon::now()->addMinutes(10),
            'special_notes' => 'Heavy towels and bedsheet drying.',
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b03->id,
            'actor_id' => $c01?->id,
            'previous_status' => null,
            'new_status' => BookingStatus::IN_PROGRESS->value,
            'action' => 'created',
            'notes' => 'Heavy towels drying cycle started by customer in Bay 3 Dryer (D-03).',
            'created_at' => Carbon::now()->subMinutes(30),
        ]);

        // 4. Assigned Booking -> Bay 4 Washer W-04 & Dryer D-04 (Wash, Dry & Fold - Drop-off Handled by Staff)
        $b04 = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1004",
            'customer_id' => null,
            'customer_name' => 'Ryan Lester Lacdang',
            'customer_phone' => '+63 917 999 1234',
            'assigned_staff_id' => $staffMember?->id, // Assigned to staff
            'assigned_machine_id' => $w04?->id,
            'assigned_washer_id' => $w04?->id,
            'assigned_dryer_id' => $d04?->id,
            'service_mode' => BookingServiceMode::DROP_OFF,
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::ASSIGNED,
            'weight_kg' => 15.00,
            'loads_count' => 2,
            'price_per_load' => 275.00,
            'total_amount' => 550.00,
            'payment_status' => 'paid',
            'payment_method' => 'gcash',
            'dropped_off_at' => Carbon::now()->subMinutes(40),
            'accepted_at' => Carbon::now()->subMinutes(35),
            'estimated_pickup_at' => $bookingCalculator->calculateEstimatedPickup(BookingServiceType::WASH_AND_DRY_AND_FOLD, BookingServiceMode::DROP_OFF, Carbon::now()->subMinutes(40)),
            'special_notes' => '2 bags: Whites and Colors. Extra fabric conditioner.',
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b04->id,
            'actor_id' => null,
            'previous_status' => null,
            'new_status' => BookingStatus::PENDING->value,
            'action' => 'created',
            'notes' => 'Counter intake for 15.00 kg drop-off wash, dry & fold.',
            'created_at' => Carbon::now()->subMinutes(40),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b04->id,
            'actor_id' => $staffMember?->id,
            'previous_status' => BookingStatus::PENDING->value,
            'new_status' => BookingStatus::ASSIGNED->value,
            'action' => 'staff_claimed',
            'notes' => 'Claimed by staff. Bay 4 Washer (W-04) and Dryer (D-04) reserved.',
            'created_at' => Carbon::now()->subMinutes(35),
        ]);

        // 5. Pending Booking -> In Queue (Wash, Dry & Fold - Drop-off Unclaimed in Queue)
        $b05 = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1005",
            'customer_id' => null,
            'customer_name' => 'Patricia Gonzales',
            'customer_phone' => '+63 918 334 5566',
            'assigned_staff_id' => null, // Unassigned drop-off in pending queue
            'assigned_machine_id' => null,
            'assigned_washer_id' => null,
            'assigned_dryer_id' => null,
            'service_mode' => BookingServiceMode::DROP_OFF,
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
            'slot_status' => BookingSlotStatus::QUEUED_WAITING,
            'status' => BookingStatus::PENDING,
            'weight_kg' => 8.00,
            'loads_count' => 1,
            'price_per_load' => 275.00,
            'total_amount' => 275.00,
            'payment_status' => 'unpaid',
            'payment_method' => 'cash',
            'dropped_off_at' => Carbon::now()->subMinutes(10),
            'estimated_pickup_at' => $bookingCalculator->calculateEstimatedPickup(BookingServiceType::WASH_AND_DRY_AND_FOLD, BookingServiceMode::DROP_OFF, Carbon::now()->subMinutes(10)),
            'special_notes' => 'Gentle cycle requested for uniforms.',
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b05->id,
            'actor_id' => null,
            'previous_status' => null,
            'new_status' => BookingStatus::PENDING->value,
            'action' => 'created',
            'notes' => 'Counter drop-off intake recorded. In queue awaiting staff claim.',
            'created_at' => Carbon::now()->subMinutes(10),
        ]);

        // 6. Ready For Pickup Booking -> Bay 5 Washer W-05 (Wash, Dry & Fold - Drop-off Packaged by Staff)
        $b06 = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1006",
            'customer_id' => null,
            'customer_name' => 'Carla Mendoza',
            'customer_phone' => '+63 998 712 3340',
            'assigned_staff_id' => $staffMember?->id, // Handled by staff
            'assigned_machine_id' => $w05?->id,
            'assigned_washer_id' => $w05?->id,
            'assigned_dryer_id' => $d05?->id,
            'service_mode' => BookingServiceMode::DROP_OFF,
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::READY_FOR_PICKUP,
            'weight_kg' => 8.00,
            'loads_count' => 1,
            'price_per_load' => 275.00,
            'total_amount' => 275.00,
            'payment_status' => 'unpaid',
            'payment_method' => 'cash',
            'dropped_off_at' => Carbon::now()->subHours(3),
            'accepted_at' => Carbon::now()->subHours(2)->subMinutes(50),
            'estimated_pickup_at' => Carbon::now()->addHours(1),
            'completed_at' => Carbon::now()->subMinutes(5),
            'special_notes' => 'Folded and bagged in Cleanqo Eco Bag #14.',
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b06->id,
            'actor_id' => null,
            'previous_status' => null,
            'new_status' => BookingStatus::PENDING->value,
            'action' => 'created',
            'notes' => 'Drop-off intake recorded.',
            'created_at' => Carbon::now()->subHours(3),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b06->id,
            'actor_id' => $staffMember?->id,
            'previous_status' => BookingStatus::PENDING->value,
            'new_status' => BookingStatus::ASSIGNED->value,
            'action' => 'staff_claimed',
            'notes' => 'Staff assigned to wash ticket.',
            'created_at' => Carbon::now()->subHours(2)->subMinutes(50),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b06->id,
            'actor_id' => $staffMember?->id,
            'previous_status' => BookingStatus::ASSIGNED->value,
            'new_status' => BookingStatus::IN_PROGRESS->value,
            'action' => 'status_updated',
            'notes' => 'Washing finished in Bay 5 Washer (W-05).',
            'created_at' => Carbon::now()->subHours(2)->subMinutes(30),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b06->id,
            'actor_id' => $staffMember?->id,
            'previous_status' => BookingStatus::IN_PROGRESS->value,
            'new_status' => BookingStatus::READY_FOR_PICKUP->value,
            'action' => 'status_updated',
            'notes' => 'Folded and bagged in Cleanqo Eco Bag #14 at pickup rack.',
            'created_at' => Carbon::now()->subMinutes(5),
        ]);

        // 7. Completed Booking -> Bay 3 Washer W-03 & Bay 2 Dryer D-02 (Wash, Dry & Fold - Drop-off Picked Up & Completed)
        $b07 = Booking::create([
            'booking_code' => "BKG-{$dateCode}-1007",
            'customer_id' => null,
            'customer_name' => 'Roberto Bautista',
            'customer_phone' => '+63 919 650 8821',
            'assigned_staff_id' => $staffMember?->id, // Handled by staff
            'assigned_machine_id' => $w03?->id,
            'assigned_washer_id' => $w03?->id,
            'assigned_dryer_id' => $d02?->id,
            'service_mode' => BookingServiceMode::DROP_OFF,
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::COMPLETED,
            'weight_kg' => 8.00,
            'loads_count' => 1,
            'price_per_load' => 275.00,
            'total_amount' => 275.00,
            'payment_status' => 'paid',
            'payment_method' => 'cash',
            'dropped_off_at' => Carbon::now()->subHours(5),
            'accepted_at' => Carbon::now()->subHours(4)->subMinutes(45),
            'estimated_pickup_at' => Carbon::now()->subHours(1),
            'completed_at' => Carbon::now()->subHours(2),
            'claimed_at' => Carbon::now()->subHour(),
            'special_notes' => 'Customer picked up and satisfied.',
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b07->id,
            'actor_id' => null,
            'previous_status' => null,
            'new_status' => BookingStatus::PENDING->value,
            'action' => 'created',
            'notes' => 'Drop-off intake recorded.',
            'created_at' => Carbon::now()->subHours(5),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b07->id,
            'actor_id' => $staffMember?->id,
            'previous_status' => BookingStatus::PENDING->value,
            'new_status' => BookingStatus::ASSIGNED->value,
            'action' => 'staff_claimed',
            'notes' => 'Claimed by staff.',
            'created_at' => Carbon::now()->subHours(4)->subMinutes(45),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b07->id,
            'actor_id' => $staffMember?->id,
            'previous_status' => BookingStatus::ASSIGNED->value,
            'new_status' => BookingStatus::IN_PROGRESS->value,
            'action' => 'status_updated',
            'notes' => 'Cycle running in Bay 3 Washer (W-03) and Bay 2 Dryer (D-02).',
            'created_at' => Carbon::now()->subHours(4)->subMinutes(30),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b07->id,
            'actor_id' => $staffMember?->id,
            'previous_status' => BookingStatus::IN_PROGRESS->value,
            'new_status' => BookingStatus::READY_FOR_PICKUP->value,
            'action' => 'status_updated',
            'notes' => 'Cleaned, folded, and placed on shelf for customer collection.',
            'created_at' => Carbon::now()->subHours(2),
        ]);

        BookingStatusHistory::create([
            'booking_id' => $b07->id,
            'actor_id' => $staffMember?->id,
            'previous_status' => BookingStatus::READY_FOR_PICKUP->value,
            'new_status' => BookingStatus::COMPLETED->value,
            'action' => 'status_updated',
            'notes' => 'Customer collected package and cash payment confirmed.',
            'created_at' => Carbon::now()->subHour(),
        ]);

        $bookingService->assignQueuedMachines($b05);
    }
}
