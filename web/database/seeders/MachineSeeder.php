<?php

namespace Database\Seeders;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Models\Machine;
use App\Models\MachineLog;
use App\Models\User;
use Illuminate\Database\Seeder;

class MachineSeeder extends Seeder
{
    /**
     * Run the database seeds with 10 all-in-one commercial laundry machines.
     */
    public function run(): void
    {
        $admin = User::query()->first();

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
                'current_cycle_mode' => MachineCycleMode::WASH,
                'current_cycle_started_at' => now()->subMinutes(20),
                'current_cycle_ends_at' => now()->addMinutes(17),
                'current_cycle_duration_minutes' => 37,
                'current_customer_name' => 'Juan Dela Cruz',
                'current_order_reference' => 'ORD-2026-081',
                'current_cycle_notes' => 'Regular cotton load - extra rinse',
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
                'current_cycle_mode' => MachineCycleMode::DRY,
                'current_cycle_started_at' => now()->subMinutes(30),
                'current_cycle_ends_at' => now()->addMinutes(10),
                'current_cycle_duration_minutes' => 40,
                'current_customer_name' => 'Ana Bautista',
                'current_order_reference' => 'ORD-2026-082',
                'current_cycle_notes' => 'Heavy towels and bedsheet drying',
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
                'current_cycle_mode' => MachineCycleMode::WASH_AND_DRY,
                'current_cycle_started_at' => now()->subMinutes(15),
                'current_cycle_ends_at' => now()->addMinutes(62),
                'current_cycle_duration_minutes' => 77,
                'current_customer_name' => 'Carlos Mendoza',
                'current_order_reference' => 'ORD-2026-083',
                'current_cycle_notes' => 'Full wash and dry combo service',
                'total_cycles_count' => 96,
                'last_maintenance_at' => now()->subDays(5),
                'notes' => 'Operational unit.',
            ],
            [
                'name' => 'Machine 04',
                'code' => 'M-04',
                'status' => MachineStatus::AVAILABLE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88404',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 128,
                'last_maintenance_at' => now()->subDays(8),
                'notes' => 'Drum sanitized and ready for use.',
            ],
            [
                'name' => 'Machine 05',
                'code' => 'M-05',
                'status' => MachineStatus::AVAILABLE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88405',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 134,
                'last_maintenance_at' => now()->subDays(14),
                'notes' => 'Clean drum and lint trap.',
            ],
            [
                'name' => 'Machine 06',
                'code' => 'M-06',
                'status' => MachineStatus::AVAILABLE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88406',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 112,
                'last_maintenance_at' => now()->subDays(2),
                'notes' => 'Available for walk-in loads.',
            ],
            [
                'name' => 'Machine 07',
                'code' => 'M-07',
                'status' => MachineStatus::COMPLETED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88407',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'current_cycle_mode' => MachineCycleMode::WASH,
                'current_cycle_started_at' => now()->subMinutes(42),
                'current_cycle_ends_at' => now()->subMinutes(5),
                'current_cycle_duration_minutes' => 37,
                'current_customer_name' => 'Sarah Jenkins',
                'current_order_reference' => 'ORD-2026-079',
                'current_cycle_notes' => 'Wash completed - transfer to folding station',
                'total_cycles_count' => 155,
                'last_maintenance_at' => now()->subDays(20),
                'notes' => 'Awaiting staff unload.',
            ],
            [
                'name' => 'Machine 08',
                'code' => 'M-08',
                'status' => MachineStatus::COMPLETED,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88408',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'current_cycle_mode' => MachineCycleMode::DRY,
                'current_cycle_started_at' => now()->subMinutes(52),
                'current_cycle_ends_at' => now()->subMinutes(12),
                'current_cycle_duration_minutes' => 40,
                'current_customer_name' => 'Miguel Santos',
                'current_order_reference' => 'ORD-2026-078',
                'current_cycle_notes' => 'Drying completed - basket #4',
                'total_cycles_count' => 163,
                'last_maintenance_at' => now()->subDays(15),
                'notes' => 'Awaiting customer pickup / unload.',
            ],
            [
                'name' => 'Machine 09',
                'code' => 'M-09',
                'status' => MachineStatus::MAINTENANCE,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88409',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 178,
                'last_maintenance_at' => now(),
                'notes' => 'Under periodic drum descaling and heating coil cleaning.',
            ],
            [
                'name' => 'Machine 10',
                'code' => 'M-10',
                'status' => MachineStatus::OUT_OF_ORDER,
                'capacity_kg' => 8.00,
                'model_number' => 'LG Commercial Combo Pro-Wash 8KG',
                'serial_number' => 'LGC-88410',
                'wash_duration_minutes' => 37,
                'dry_duration_minutes' => 40,
                'total_cycles_count' => 89,
                'last_maintenance_at' => now()->subDays(30),
                'notes' => 'Drain pump error E24. Replacement part arriving tomorrow.',
            ],
        ];

        foreach ($machines as $data) {
            /** @var Machine $machine */
            $machine = Machine::query()->updateOrCreate(
                ['code' => $data['code']],
                $data
            );

            // Create initial historical log records
            if ($machine->status === MachineStatus::RUNNING) {
                MachineLog::query()->create([
                    'machine_id' => $machine->id,
                    'action' => 'cycle_started',
                    'cycle_mode' => $machine->current_cycle_mode,
                    'duration_minutes' => $machine->current_cycle_duration_minutes,
                    'previous_status' => MachineStatus::AVAILABLE->value,
                    'new_status' => MachineStatus::RUNNING->value,
                    'triggered_by_user_id' => $admin?->id,
                    'customer_name' => $machine->current_customer_name,
                    'order_reference' => $machine->current_order_reference,
                    'notes' => $machine->current_cycle_notes,
                    'started_at' => $machine->current_cycle_started_at,
                ]);
            } elseif ($machine->status === MachineStatus::COMPLETED) {
                MachineLog::query()->create([
                    'machine_id' => $machine->id,
                    'action' => 'cycle_completed',
                    'cycle_mode' => $machine->current_cycle_mode,
                    'duration_minutes' => $machine->current_cycle_duration_minutes,
                    'previous_status' => MachineStatus::RUNNING->value,
                    'new_status' => MachineStatus::COMPLETED->value,
                    'triggered_by_user_id' => $admin?->id,
                    'customer_name' => $machine->current_customer_name,
                    'order_reference' => $machine->current_order_reference,
                    'notes' => 'Cycle finished successfully.',
                    'started_at' => $machine->current_cycle_started_at,
                    'completed_at' => $machine->current_cycle_ends_at,
                ]);
            } elseif ($machine->status === MachineStatus::MAINTENANCE) {
                MachineLog::query()->create([
                    'machine_id' => $machine->id,
                    'action' => 'maintenance_logged',
                    'previous_status' => MachineStatus::AVAILABLE->value,
                    'new_status' => MachineStatus::MAINTENANCE->value,
                    'triggered_by_user_id' => $admin?->id,
                    'notes' => $machine->notes,
                    'started_at' => now()->subHours(2),
                ]);
            }
        }
    }
}
