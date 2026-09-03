<?php

namespace Database\Seeders;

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

        $empMaria = $employees->firstWhere('name', 'Maria Santos') ?? $employees->first();
        $empAris = $employees->firstWhere('name', 'Aris Cruz') ?? $employees->skip(1)->first();
        $empJohn = $employees->firstWhere('name', 'John Doe') ?? $employees->last();

        $m01 = $machines->firstWhere('code', 'M-01');
        $m02 = $machines->firstWhere('code', 'M-02');
        $m03 = $machines->firstWhere('code', 'M-03');
        $m04 = $machines->firstWhere('code', 'M-04');

        $c01 = $customers->first();
        $c02 = $customers->skip(1)->first();
        $c03 = $customers->skip(2)->first();

        // 1. Pending Drop-off Booking (New walk-in intake, waiting for staff assignment)
        Booking::create([
            'booking_code' => 'BKG-'.Carbon::now()->format('Ymd').'-1001',
            'customer_id' => $c01?->id,
            'customer_name' => $c01?->name ?? 'Juan Dela Cruz',
            'customer_phone' => '+63 917 842 1093',
            'assigned_employee_id' => null,
            'assigned_machine_id' => null,
            'service_type' => BookingServiceType::DROP_OFF,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::PENDING,
            'weight_kg' => 7.80,
            'loads_count' => 1,
            'price_per_load' => 275.00,
            'total_amount' => 275.00,
            'payment_status' => 'unpaid',
            'payment_method' => 'cash',
            'dropped_off_at' => Carbon::now()->subMinutes(15),
            'estimated_pickup_at' => app(BookingService::class)->calculateEstimatedPickup(BookingServiceType::DROP_OFF, Carbon::now()->subMinutes(15)),
            'special_notes' => 'Fabric conditioner preference: Downy Floral Passion.',
        ]);

        // 2. Assigned Drop-off Booking (Assigned to Maria Santos, in washing queue)
        Booking::create([
            'booking_code' => 'BKG-'.Carbon::now()->format('Ymd').'-1002',
            'customer_id' => $c02?->id,
            'customer_name' => $c02?->name ?? 'Sarah Jenkins',
            'customer_phone' => '+63 928 554 9912',
            'assigned_employee_id' => $empMaria?->id,
            'assigned_machine_id' => $m01?->id,
            'service_type' => BookingServiceType::DROP_OFF,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::ASSIGNED,
            'weight_kg' => 14.50,
            'loads_count' => 2,
            'price_per_load' => 275.00,
            'total_amount' => 550.00,
            'payment_status' => 'paid',
            'payment_method' => 'gcash',
            'dropped_off_at' => Carbon::now()->subMinutes(45),
            'estimated_pickup_at' => app(BookingService::class)->calculateEstimatedPickup(BookingServiceType::DROP_OFF, Carbon::now()->subMinutes(45)),
            'special_notes' => '2 bags: 1 Whites, 1 Colors. Separate wash requested.',
        ]);

        // 3. In Progress Self-Service (Customer directly grabbed M-02)
        Booking::create([
            'booking_code' => 'BKG-'.Carbon::now()->format('Ymd').'-1003',
            'customer_id' => $c03?->id,
            'customer_name' => $c03?->name ?? 'Michael Reyes',
            'customer_phone' => '+63 905 321 4478',
            'assigned_employee_id' => null,
            'assigned_machine_id' => $m02?->id,
            'service_type' => BookingServiceType::SELF_SERVICE,
            'slot_status' => BookingSlotStatus::SLOT_SECURED,
            'status' => BookingStatus::IN_PROGRESS,
            'weight_kg' => 6.50,
            'loads_count' => 1,
            'price_per_load' => 160.00,
            'total_amount' => 160.00,
            'payment_status' => 'paid',
            'payment_method' => 'maya',
            'dropped_off_at' => Carbon::now()->subMinutes(20),
            'estimated_pickup_at' => Carbon::now()->addMinutes(57),
            'special_notes' => 'Self-service combo wash & dry.',
        ]);

        // 4. Ready for Pickup Drop-off Booking (Folded & packed by Aris Cruz)
        Booking::create([
            'booking_code' => 'BKG-'.Carbon::now()->format('Ymd').'-1004',
            'customer_id' => null,
            'customer_name' => 'Carla Mendoza',
            'customer_phone' => '+63 998 712 3340',
            'assigned_employee_id' => $empAris?->id,
            'assigned_machine_id' => $m03?->id,
            'service_type' => BookingServiceType::DROP_OFF,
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
            'completed_at' => Carbon::now()->subMinutes(10),
            'special_notes' => 'Folded and bagged in Cleanqo Eco Bag #14.',
        ]);

        // 5. Completed Booking (Claimed earlier today)
        Booking::create([
            'booking_code' => 'BKG-'.Carbon::now()->format('Ymd').'-1005',
            'customer_id' => null,
            'customer_name' => 'Roberto Bautista',
            'customer_phone' => '+63 919 650 8821',
            'assigned_employee_id' => $empJohn?->id,
            'assigned_machine_id' => $m04?->id,
            'service_type' => BookingServiceType::DROP_OFF,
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
            'special_notes' => 'Customer satisfied. Paid exact amount.',
        ]);
    }
}
