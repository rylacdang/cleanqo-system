<?php

namespace Database\Seeders;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class MachineSeeder extends Seeder
{
    /**
     * Run the database seeds with 10 commercial laundry machines connected to bookings.
     */
    public function run(): void
    {
        $admin = User::query()->first();
        $dateCode = Carbon::now()->format('Ymd');

        $machines = [
            [
                'name' => 'Machine 01',
                'code' => 'M-01',
                'status' => MachineStatus::RUNNING,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88401',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'current_cycle_mode' => MachineCycleMode::WASH_AND_DRY,
                'current_cycle_started_at' => now()->subMinutes(25),
                'current_cycle_ends_at' => now()->addMinutes(52),
                'current_cycle_duration_minutes' => 77,
                'current_customer_name' => 'Michael Reyes',
                'current_order_reference' => "BKG-{$dateCode}-1001",
                'current_cycle_notes' => 'Full wash & dry combo cycle in progress',
                'total_cycles_count' => 142,
                'last_maintenance_at' => now()->subDays(12),
                'notes' => 'Operational unit at front row.',
            ],
            [
                'name' => 'Machine 02',
                'code' => 'M-02',
                'status' => MachineStatus::RUNNING,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88402',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'current_cycle_mode' => MachineCycleMode::WASH,
                'current_cycle_started_at' => now()->subMinutes(15),
                'current_cycle_ends_at' => now()->addMinutes(22),
                'current_cycle_duration_minutes' => 37,
                'current_customer_name' => 'Sarah Jenkins',
                'current_order_reference' => "BKG-{$dateCode}-1002",
                'current_cycle_notes' => 'Wash only cycle with delicate settings',
                'total_cycles_count' => 119,
                'last_maintenance_at' => now()->subDays(18),
                'notes' => 'Operational unit.',
            ],
            [
                'name' => 'Machine 03',
                'code' => 'M-03',
                'status' => MachineStatus::RUNNING,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88403',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'current_cycle_mode' => MachineCycleMode::DRY,
                'current_cycle_started_at' => now()->subMinutes(30),
                'current_cycle_ends_at' => now()->addMinutes(10),
                'current_cycle_duration_minutes' => 40,
                'current_customer_name' => 'Juan Dela Cruz',
                'current_order_reference' => "BKG-{$dateCode}-1003",
                'current_cycle_notes' => 'High-heat tumble drying for bedsheets',
                'total_cycles_count' => 96,
                'last_maintenance_at' => now()->subDays(5),
                'notes' => 'Operational unit.',
            ],
            [
                'name' => 'Machine 04',
                'code' => 'M-04',
                'status' => MachineStatus::RESERVED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88404',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'current_customer_name' => 'Ryan Lester Lacdang',
                'current_order_reference' => "BKG-{$dateCode}-1004",
                'current_cycle_notes' => 'Reserved for drop-off processing',
                'total_cycles_count' => 128,
                'last_maintenance_at' => now()->subDays(8),
                'notes' => 'Drum sanitized and reserved for booking intake.',
            ],
            [
                'name' => 'Machine 05',
                'code' => 'M-05',
                'status' => MachineStatus::RESERVED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88405',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'current_customer_name' => 'Patricia Gonzales',
                'current_order_reference' => "BKG-{$dateCode}-1005",
                'current_cycle_notes' => 'Reserved for upcoming wash queue',
                'total_cycles_count' => 134,
                'last_maintenance_at' => now()->subDays(14),
                'notes' => 'Reserved bay.',
            ],
            [
                'name' => 'Machine 06',
                'code' => 'M-06',
                'status' => MachineStatus::COMPLETED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88406',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'current_cycle_mode' => MachineCycleMode::WASH_AND_DRY,
                'current_cycle_started_at' => now()->subMinutes(80),
                'current_cycle_ends_at' => now()->subMinutes(3),
                'current_cycle_duration_minutes' => 77,
                'current_customer_name' => 'Carla Mendoza',
                'current_order_reference' => "BKG-{$dateCode}-1006",
                'current_cycle_notes' => 'Cycle finished - transfer to folding station',
                'total_cycles_count' => 112,
                'last_maintenance_at' => now()->subDays(2),
                'notes' => 'Awaiting staff unload & folding.',
            ],
            [
                'name' => 'Machine 07',
                'code' => 'M-07',
                'status' => MachineStatus::AVAILABLE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88407',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 155,
                'last_maintenance_at' => now()->subDays(20),
                'notes' => 'Sanitized and ready for walk-in or drop-off.',
            ],
            [
                'name' => 'Machine 08',
                'code' => 'M-08',
                'status' => MachineStatus::AVAILABLE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88408',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 88,
                'last_maintenance_at' => now()->subDays(10),
                'notes' => 'Sanitized and ready for use.',
            ],
            [
                'name' => 'Machine 09',
                'code' => 'M-09',
                'status' => MachineStatus::AVAILABLE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88409',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 174,
                'last_maintenance_at' => now()->subDays(3),
                'notes' => 'Sanitized and ready for use.',
            ],
            [
                'name' => 'Machine 10',
                'code' => 'M-10',
                'status' => MachineStatus::MAINTENANCE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88410',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 210,
                'last_maintenance_at' => now()->subDays(1),
                'notes' => 'Scheduled preventive maintenance and water filter replacement.',
            ],
        ];

        foreach ($machines as $machineData) {
            $machine = Machine::query()->updateOrCreate(
                ['code' => $machineData['code']],
                $machineData
            );

            // Seed initial log entry
            MachineLog::query()->firstOrCreate(
                [
                    'machine_id' => $machine->id,
                    'action' => 'seed_initialized',
                ],
                [
                    'previous_status' => null,
                    'new_status' => $machine->status->value,
                    'triggered_by_user_id' => $admin?->id,
                    'cycle_mode' => $machine->current_cycle_mode?->value,
                    'notes' => 'Initial setup and telemetry sync.',
                    'created_at' => now()->subDays(30),
                ]
            );
        }
    }
}
