<?php

namespace Database\Seeders;

use App\Enums\SupplyCategory;
use App\Models\Supply;
use Illuminate\Database\Seeder;

class SupplySeeder extends Seeder
{
    /**
     * Run the database seeds with authentic Philippine laundromat supplies.
     */
    public function run(): void
    {
        $supplies = [
            [
                'name' => 'Ariel Power Liquid Detergent Scoop (Single Dose)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 50,
                'unit' => 'cups',
                'min_stock_alert' => 15,
                'unit_price' => 25.00,
            ],
            [
                'name' => 'Surf Professional Liquid Detergent Cup (Single Dose)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 60,
                'unit' => 'cups',
                'min_stock_alert' => 15,
                'unit_price' => 20.00,
            ],
            [
                'name' => 'Downy Sunrise Fresh Fabric Softener Cup (Single Dose)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 45,
                'unit' => 'cups',
                'min_stock_alert' => 15,
                'unit_price' => 20.00,
            ],
            [
                'name' => 'Downy Mystique Concentrate Cup (Single Dose)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 40,
                'unit' => 'cups',
                'min_stock_alert' => 10,
                'unit_price' => 25.00,
            ],
            [
                'name' => 'Biodegradable Plastic Laundry Bags (Medium - 15kg, 100pcs/pack)',
                'category' => SupplyCategory::PACKAGING,
                'stock' => 45,
                'unit' => 'packs',
                'min_stock_alert' => 10,
                'unit_price' => 180.00,
            ],
        ];

        foreach ($supplies as $supply) {
            Supply::query()->updateOrCreate(
                ['name' => $supply['name']],
                $supply
            );
        }
    }
}
