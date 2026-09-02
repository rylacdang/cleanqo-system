<?php

namespace Database\Factories;

use App\Enums\SupplyCategory;
use App\Models\Supply;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Supply>
 */
class SupplyFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->randomElement([
                'Ariel Power Liquid Detergent',
                'Tide Liquid Laundry Detergent',
                'Downy Fabric Softener Mystique',
                'Surf Concentrated Fabric Conditioner',
                'Zonrox Color-Safe Bleach',
                'Clorox Disinfecting Bleach',
                'Vanish Oxi Action Stain Remover',
                'Baking Soda Laundry Booster',
                'Biodegradable Laundry Plastic Bags',
                'Heavy Duty Laundry Mesh Nets',
            ]),
            'category' => fake()->randomElement(SupplyCategory::cases()),
            'stock' => fake()->numberBetween(15, 100),
            'unit' => fake()->randomElement(['bottles', 'liters', 'gallons', 'packs', 'boxes']),
            'min_stock_alert' => 10,
            'unit_price' => fake()->randomFloat(2, 50, 650),
        ];
    }

    public function lowStock(): static
    {
        return $this->state(fn () => [
            'stock' => 5,
            'min_stock_alert' => 10,
        ]);
    }

    public function outOfStock(): static
    {
        return $this->state(fn () => [
            'stock' => 0,
            'min_stock_alert' => 10,
        ]);
    }

    public function detergent(): static
    {
        return $this->state(fn () => [
            'name' => 'Ariel Power Liquid Detergent',
            'category' => SupplyCategory::DETERGENT,
            'unit' => 'bottles',
        ]);
    }
}
