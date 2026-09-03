<?php

namespace Database\Seeders;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingSlotStatus;
use App\Enums\BookingStatus;
use App\Enums\Role;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class BookingSeeder extends Seeder
{
    public function run(): void
    {
        $employees = User::where('role', Role::EMPLOYEE)->get();
        $customers = User::where('role', Role::CUSTOMER)->get();
        $machines = Machine::all();

        $empStaff = $employees->first();
        $c01 = $customers->first();
        $dateCode = Carbon::now()->format('Ymd');

        $m01 = $machines->firstWhere('code', 'M-01');
        $m02 = $machines->firstWhere('code', 'M-02');
        $m03 = $machines->firstWhere('code', 'M-03');
        $m04 = $machines->firstWhere('code', 'M-04');
        $m05 = $machines->firstWhere('code', 'M-05');
        $m06 = $machines->firstWhere('code', 'M-06');
        $m09 = $machines->firstWhere('code', 'M-09');

        $bookingService = app(BookingService::class);

        // 1. In Progress Booking -> Machine M-01 (Wash & Dry Combo - Self-Service)
        Booking::create([
            'booking_code' => "BKG-{$dateCode}-1001",
            'customer_id' => null,
            'customer_name' => 'Michael Reyes',
            'customer_phone' => '+63 905 321 4478',
            'assigned_employee_id' => $empStaff?->id,
            'assigned_machine_id' => $m01?->id,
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
            'dropped_off_at' => Carbon::now()->subMinutes(25),
            'estimated_pickup_at' => Carbon::now()->addMinutes(52),
            'special_notes' => 'Combo wash and dry load in Bay M-01.',
        ]);

        // 2. In Progress Booking -> Machine M-02 (Wash Only - Self-Service)
        Booking::create([
            'booking_code' => "BKG-{$dateCode}-1002",
            'customer_id' => null,
            'customer_name' => 'Sarah Jenkins',
            'customer_phone' => '+63 928 554 9912',
            'assigned_employee_id' => null,
            'assigned_machine_id' => $m02?->id,
            'service_mode' => BookingServiceMode::SELF_SERVICE,
            'service_type' => BookingServiceType::WASH,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::IN_PROGRESS,
            'weight_kg' => 7.50,
            'loads_count' => 1,
            'price_per_load' => 80.00,
            'total_amount' => 80.00,
            'payment_status' => 'paid',
            'payment_method' => 'maya',
            'dropped_off_at' => Carbon::now()->subMinutes(15),
            'estimated_pickup_at' => Carbon::now()->addMinutes(22),
            'special_notes' => 'Self-service quick wash cycle.',
        ]);

        // 3. In Progress Booking -> Machine M-03 (Dry Only - Self-Service)
        Booking::create([
            'booking_code' => "BKG-{$dateCode}-1003",
            'customer_id' => $c01?->id,
            'customer_name' => 'Juan Dela Cruz',
            'customer_phone' => '+63 917 842 1093',
            'assigned_employee_id' => $empStaff?->id,
            'assigned_machine_id' => $m03?->id,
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

        // 4. Assigned Booking -> Machine M-04 (Wash, Dry & Fold - Drop-off)
        Booking::create([
            'booking_code' => "BKG-{$dateCode}-1004",
            'customer_id' => null,
            'customer_name' => 'Ryan Lester Lacdang',
            'customer_phone' => '+63 917 999 1234',
            'assigned_employee_id' => $empStaff?->id,
            'assigned_machine_id' => $m04?->id,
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
            'estimated_pickup_at' => $bookingService->calculateEstimatedPickup(BookingServiceType::WASH_AND_DRY_AND_FOLD, BookingServiceMode::DROP_OFF, Carbon::now()->subMinutes(40)),
            'special_notes' => '2 bags: Whites and Colors. Extra fabric conditioner.',
        ]);

        // 5. Pending Booking -> Machine M-05 (Wash, Dry & Fold - Drop-off Reserved Bay, Pending Staff)
        Booking::create([
            'booking_code' => "BKG-{$dateCode}-1005",
            'customer_id' => null,
            'customer_name' => 'Patricia Gonzales',
            'customer_phone' => '+63 918 334 5566',
            'assigned_employee_id' => null,
            'assigned_machine_id' => $m05?->id,
            'service_mode' => BookingServiceMode::DROP_OFF,
            'service_type' => BookingServiceType::WASH_AND_DRY_AND_FOLD,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::PENDING,
            'weight_kg' => 8.00,
            'loads_count' => 1,
            'price_per_load' => 275.00,
            'total_amount' => 275.00,
            'payment_status' => 'unpaid',
            'payment_method' => 'cash',
            'dropped_off_at' => Carbon::now()->subMinutes(10),
            'estimated_pickup_at' => $bookingService->calculateEstimatedPickup(BookingServiceType::WASH_AND_DRY_AND_FOLD, BookingServiceMode::DROP_OFF, Carbon::now()->subMinutes(10)),
            'special_notes' => 'Gentle cycle requested for uniforms.',
        ]);

        // 6. Ready For Pickup Booking -> Machine M-06 (Wash, Dry & Fold - Drop-off Completed & Packaged)
        Booking::create([
            'booking_code' => "BKG-{$dateCode}-1006",
            'customer_id' => null,
            'customer_name' => 'Carla Mendoza',
            'customer_phone' => '+63 998 712 3340',
            'assigned_employee_id' => $empStaff?->id,
            'assigned_machine_id' => $m06?->id,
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
            'estimated_pickup_at' => Carbon::now()->addHours(1),
            'completed_at' => Carbon::now()->subMinutes(5),
            'special_notes' => 'Folded and bagged in Cleanqo Eco Bag #14.',
        ]);

        // 7. Completed Booking -> Machine M-09 (Wash, Dry & Fold - Drop-off Picked Up)
        Booking::create([
            'booking_code' => "BKG-{$dateCode}-1007",
            'customer_id' => null,
            'customer_name' => 'Roberto Bautista',
            'customer_phone' => '+63 919 650 8821',
            'assigned_employee_id' => $empStaff?->id,
            'assigned_machine_id' => $m09?->id,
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
            'estimated_pickup_at' => Carbon::now()->subHours(1),
            'completed_at' => Carbon::now()->subHours(2),
            'claimed_at' => Carbon::now()->subHour(),
            'special_notes' => 'Customer picked up and satisfied.',
        ]);
    }
}
