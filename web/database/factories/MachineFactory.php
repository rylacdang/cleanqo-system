<?php

namespace Database\Factories;

use App\Enums\MachineCycleMode;
use App\Enums\MachineStatus;
use App\Enums\MachineType;
use App\Models\Machine;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Machine>
 */
class MachineFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $type = fake()->randomElement([MachineType::WASHER, MachineType::DRYER]);
        $prefix = $type === MachineType::WASHER ? 'W' : 'D';
        $code = fake()->unique()->bothify("{$prefix}-####");
        $bay = fake()->numberBetween(1, 5);

        return [
            'name' => "Bay {$bay} - ".($type === MachineType::WASHER ? 'Washer' : 'Dryer'),
            'code' => $code,
            'type' => $type,
            'stack_bay' => $bay,
            'stack_position' => $type->defaultPosition(),
            'duration_minutes' => $type->defaultDurationMinutes(),
            'status' => MachineStatus::AVAILABLE,
            'capacity_kg' => 8.00,
            'model_number' => $type === MachineType::WASHER ? 'LG Titan-C Commercial Washer' : 'LG Titan-C Commercial Dryer',
            'serial_number' => fake()->regexify('[A-Z]{3}-[0-9]{6}'),
            'total_cycles_count' => fake()->numberBetween(10, 150),
            'last_maintenance_at' => fake()->optional()->dateTimeBetween('-30 days', 'now'),
            'notes' => null,
        ];
    }

    /**
     * State for washer machine.
     */
    public function washer(?int $bay = null): static
    {
        return $this->state(function (array $attributes) use ($bay) {
            $bayNum = $bay ?? ($attributes['stack_bay'] ?? 1);

            return [
                'type' => MachineType::WASHER,
                'stack_bay' => $bayNum,
                'stack_position' => 'bottom',
                'name' => "Bay {$bayNum} - Washer",
                'code' => sprintf('W-%02d', $bayNum),
                'duration_minutes' => 37,
                'model_number' => 'LG Titan-C Commercial Washer',
            ];
        });
    }

    /**
     * State for dryer machine.
     */
    public function dryer(?int $bay = null): static
    {
        return $this->state(function (array $attributes) use ($bay) {
            $bayNum = $bay ?? ($attributes['stack_bay'] ?? 1);

            return [
                'type' => MachineType::DRYER,
                'stack_bay' => $bayNum,
                'stack_position' => 'top',
                'name' => "Bay {$bayNum} - Dryer",
                'code' => sprintf('D-%02d', $bayNum),
                'duration_minutes' => 40,
                'model_number' => 'LG Titan-C Commercial Dryer',
            ];
        });
    }

    /**
     * State for available machine.
     */
    public function available(): static
    {
        return $this->state(fn () => [
            'status' => MachineStatus::AVAILABLE,
            'current_cycle_mode' => null,
            'current_cycle_started_at' => null,
            'current_cycle_ends_at' => null,
            'current_cycle_duration_minutes' => null,
            'current_customer_name' => null,
            'current_order_reference' => null,
            'current_cycle_notes' => null,
        ]);
    }

    /**
     * State for actively running machine.
     */
    public function running(?MachineCycleMode $mode = null): static
    {
        $cycleMode = $mode ?? MachineCycleMode::WASH;
        $duration = $cycleMode->defaultDurationMinutes();

        return $this->state(fn () => [
            'status' => MachineStatus::RUNNING,
            'current_cycle_mode' => $cycleMode,
            'current_cycle_started_at' => now()->subMinutes(10),
            'current_cycle_ends_at' => now()->addMinutes($duration - 10),
            'current_cycle_duration_minutes' => $duration,
            'current_customer_name' => fake()->name(),
            'current_order_reference' => 'ORD-'.fake()->numberBetween(1000, 9999),
            'current_cycle_notes' => 'Load in progress',
        ]);
    }

    /**
     * State for completed cycle needing unloading.
     */
    public function completed(): static
    {
        return $this->state(fn () => [
            'status' => MachineStatus::COMPLETED,
            'current_cycle_mode' => MachineCycleMode::WASH,
            'current_cycle_started_at' => now()->subMinutes(45),
            'current_cycle_ends_at' => now()->subMinutes(8),
            'current_cycle_duration_minutes' => 37,
            'current_customer_name' => fake()->name(),
            'current_order_reference' => 'ORD-'.fake()->numberBetween(1000, 9999),
            'current_cycle_notes' => 'Finished, awaiting unloading',
        ]);
    }

    /**
     * State for machine under maintenance.
     */
    public function maintenance(): static
    {
        return $this->state(fn () => [
            'status' => MachineStatus::MAINTENANCE,
            'last_maintenance_at' => now(),
            'notes' => 'Routine drum cleaning and filter inspection.',
        ]);
    }

    /**
     * State for out of order machine.
     */
    public function outOfOrder(): static
    {
        return $this->state(fn () => [
            'status' => MachineStatus::OUT_OF_ORDER,
            'notes' => 'Drain pump error. Technician scheduled.',
        ]);
    }
}
