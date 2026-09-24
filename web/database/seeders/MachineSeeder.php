<?php

namespace Database\Seeders;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Enums\MachineType;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class MachineSeeder extends Seeder
{
    /**
     * Run the database seeds with 5 stacked bays (5 Dryers on Top, 5 Washers Below).
     */
    public function run(): void
    {
        $admin = User::query()->first();
        $dateCode = Carbon::now()->format('Ymd');

        $machines = [
            // Bay 1: Washer (Bottom) + Dryer (Top)
            [
                'name' => 'Bay 1 - Washer',
                'code' => 'W-01',
                'type' => MachineType::WASHER,
                'stack_bay' => 1,
                'stack_position' => 'bottom',
                'duration_minutes' => 37,
                'status' => MachineStatus::RUNNING,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Washer Titan-C',
                'serial_number' => 'LGW-88101',
                'current_cycle_mode' => MachineCycleMode::WASH,
                'current_cycle_started_at' => now()->subMinutes(20),
                'current_cycle_ends_at' => now()->addMinutes(17),
                'current_cycle_duration_minutes' => 37,
                'current_customer_name' => 'Michael Reyes',
                'current_order_reference' => "BKG-{$dateCode}-1001",
                'current_cycle_notes' => 'Wash cycle in progress for combo order',
                'total_cycles_count' => 142,
                'last_maintenance_at' => now()->subDays(12),
                'notes' => 'Bay 1 bottom washer unit.',
            ],
            [
                'name' => 'Bay 1 - Dryer',
                'code' => 'D-01',
                'type' => MachineType::DRYER,
                'stack_bay' => 1,
                'stack_position' => 'top',
                'duration_minutes' => 40,
                'status' => MachineStatus::RESERVED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Dryer Titan-C',
                'serial_number' => 'LGD-88101',
                'current_customer_name' => 'Michael Reyes',
                'current_order_reference' => "BKG-{$dateCode}-1001",
                'current_cycle_notes' => 'Reserved for upcoming combo dry cycle',
                'total_cycles_count' => 138,
                'last_maintenance_at' => now()->subDays(12),
                'notes' => 'Bay 1 top dryer unit.',
            ],

            // Bay 2: Washer (Bottom) + Dryer (Top)
            [
                'name' => 'Bay 2 - Washer',
                'code' => 'W-02',
                'type' => MachineType::WASHER,
                'stack_bay' => 2,
                'stack_position' => 'bottom',
                'duration_minutes' => 37,
                'status' => MachineStatus::RUNNING,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Washer Titan-C',
                'serial_number' => 'LGW-88102',
                'current_cycle_mode' => MachineCycleMode::WASH,
                'current_cycle_started_at' => now()->subMinutes(15),
                'current_cycle_ends_at' => now()->addMinutes(22),
                'current_cycle_duration_minutes' => 37,
                'current_customer_name' => 'Sarah Jenkins',
                'current_order_reference' => "BKG-{$dateCode}-1002",
                'current_cycle_notes' => 'Wash only cycle with delicate settings',
                'total_cycles_count' => 119,
                'last_maintenance_at' => now()->subDays(18),
                'notes' => 'Bay 2 bottom washer unit.',
            ],
            [
                'name' => 'Bay 2 - Dryer',
                'code' => 'D-02',
                'type' => MachineType::DRYER,
                'stack_bay' => 2,
                'stack_position' => 'top',
                'duration_minutes' => 40,
                'status' => MachineStatus::AVAILABLE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Dryer Titan-C',
                'serial_number' => 'LGD-88102',
                'total_cycles_count' => 110,
                'last_maintenance_at' => now()->subDays(18),
                'notes' => 'Bay 2 top dryer unit.',
            ],

            // Bay 3: Washer (Bottom) + Dryer (Top)
            [
                'name' => 'Bay 3 - Washer',
                'code' => 'W-03',
                'type' => MachineType::WASHER,
                'stack_bay' => 3,
                'stack_position' => 'bottom',
                'duration_minutes' => 37,
                'status' => MachineStatus::AVAILABLE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Washer Titan-C',
                'serial_number' => 'LGW-88103',
                'total_cycles_count' => 98,
                'last_maintenance_at' => now()->subDays(5),
                'notes' => 'Bay 3 bottom washer unit.',
            ],
            [
                'name' => 'Bay 3 - Dryer',
                'code' => 'D-03',
                'type' => MachineType::DRYER,
                'stack_bay' => 3,
                'stack_position' => 'top',
                'duration_minutes' => 40,
                'status' => MachineStatus::RUNNING,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Dryer Titan-C',
                'serial_number' => 'LGD-88103',
                'current_cycle_mode' => MachineCycleMode::DRY,
                'current_cycle_started_at' => now()->subMinutes(30),
                'current_cycle_ends_at' => now()->addMinutes(10),
                'current_cycle_duration_minutes' => 40,
                'current_customer_name' => 'Juan Dela Cruz',
                'current_order_reference' => "BKG-{$dateCode}-1003",
                'current_cycle_notes' => 'High-heat tumble drying for bedsheets',
                'total_cycles_count' => 96,
                'last_maintenance_at' => now()->subDays(5),
                'notes' => 'Bay 3 top dryer unit.',
            ],

            // Bay 4: Washer (Bottom) + Dryer (Top)
            [
                'name' => 'Bay 4 - Washer',
                'code' => 'W-04',
                'type' => MachineType::WASHER,
                'stack_bay' => 4,
                'stack_position' => 'bottom',
                'duration_minutes' => 37,
                'status' => MachineStatus::RESERVED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Washer Titan-C',
                'serial_number' => 'LGW-88104',
                'current_customer_name' => 'Ryan Lester Lacdang',
                'current_order_reference' => "BKG-{$dateCode}-1004",
                'current_cycle_notes' => 'Reserved for drop-off washing',
                'total_cycles_count' => 128,
                'last_maintenance_at' => now()->subDays(8),
                'notes' => 'Bay 4 bottom washer unit.',
            ],
            [
                'name' => 'Bay 4 - Dryer',
                'code' => 'D-04',
                'type' => MachineType::DRYER,
                'stack_bay' => 4,
                'stack_position' => 'top',
                'duration_minutes' => 40,
                'status' => MachineStatus::RESERVED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Dryer Titan-C',
                'serial_number' => 'LGD-88104',
                'current_customer_name' => 'Ryan Lester Lacdang',
                'current_order_reference' => "BKG-{$dateCode}-1004",
                'current_cycle_notes' => 'Reserved for paired drop-off drying',
                'total_cycles_count' => 124,
                'last_maintenance_at' => now()->subDays(8),
                'notes' => 'Bay 4 top dryer unit.',
            ],

            // Bay 5: Washer (Bottom) + Dryer (Top)
            [
                'name' => 'Bay 5 - Washer',
                'code' => 'W-05',
                'type' => MachineType::WASHER,
                'stack_bay' => 5,
                'stack_position' => 'bottom',
                'duration_minutes' => 37,
                'status' => MachineStatus::COMPLETED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Washer Titan-C',
                'serial_number' => 'LGW-88105',
                'current_cycle_mode' => MachineCycleMode::WASH,
                'current_cycle_started_at' => now()->subMinutes(40),
                'current_cycle_ends_at' => now()->subMinutes(3),
                'current_cycle_duration_minutes' => 37,
                'current_customer_name' => 'Carla Mendoza',
                'current_order_reference' => "BKG-{$dateCode}-1006",
                'current_cycle_notes' => 'Wash completed, awaiting transfer/unload',
                'total_cycles_count' => 112,
                'last_maintenance_at' => now()->subDays(2),
                'notes' => 'Bay 5 bottom washer unit.',
            ],
            [
                'name' => 'Bay 5 - Dryer',
                'code' => 'D-05',
                'type' => MachineType::DRYER,
                'stack_bay' => 5,
                'stack_position' => 'top',
                'duration_minutes' => 40,
                'status' => MachineStatus::MAINTENANCE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Dryer Titan-C',
                'serial_number' => 'LGD-88105',
                'total_cycles_count' => 210,
                'last_maintenance_at' => now()->subDays(1),
                'notes' => 'Scheduled lint trap cleaning and heat sensor calibration.',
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
                    'notes' => 'Initial setup and bay registration.',
                    'created_at' => now()->subDays(30),
                ]
            );
        }
    }
}
