<?php

namespace Database\Seeders;

use App\Enums\SupplyCategory;
use App\Models\Supply;
use Illuminate\Database\Seeder;

class SupplySeeder extends Seeder
{
    /**
     * Seed individually sold laundry sachets with Philippine retail reference prices.
     * Prices are per sachet, based on retailer listings checked on 2026-10-22.
     *
     * @see https://primomart.ph/collections/laundry
     * @see https://www.magicstarsupermarket.com/products/downy-sunrise-fresh-43ml
     */
    public function run(): void
    {
        $supplies = [
            [
                'name' => 'Ariel Power Gel Liquid Detergent Sunrise Fresh (64g Sachet)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 50,
                'unit' => 'sachets',
                'min_stock_alert' => 15,
                'unit_price' => 14.50,
            ],
            [
                'name' => 'Ariel Power Gel Liquid Detergent with Downy (60g Sachet)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 60,
                'unit' => 'sachets',
                'min_stock_alert' => 15,
                'unit_price' => 15.00,
            ],
            [
                'name' => 'Downy Sunrise Fresh Fabric Conditioner (38ml Sachet)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 45,
                'unit' => 'sachets',
                'min_stock_alert' => 15,
                'unit_price' => 8.95,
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
