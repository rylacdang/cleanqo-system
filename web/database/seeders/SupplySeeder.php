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
            // Detergents
            [
                'name' => 'Ariel Power Liquid Sunrise Fresh (Commercial 5L)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 28,
                'unit' => 'bottles',
                'min_stock_alert' => 8,
                'unit_price' => 480.00,
            ],
            [
                'name' => 'Ariel Complete Liquid Detergent Passion (Gallon)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 19,
                'unit' => 'gallons',
                'min_stock_alert' => 6,
                'unit_price' => 395.00,
            ],
            [
                'name' => 'Tide Professional Liquid Laundry Detergent (Commercial Gallon)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 34,
                'unit' => 'gallons',
                'min_stock_alert' => 10,
                'unit_price' => 420.00,
            ],
            [
                'name' => 'Breeze Power Clean Liquid Concentrate (4L)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 15,
                'unit' => 'bottles',
                'min_stock_alert' => 5,
                'unit_price' => 375.00,
            ],
            [
                'name' => 'Surf Professional Sun Fresh Liquid (Gallon)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 42,
                'unit' => 'gallons',
                'min_stock_alert' => 10,
                'unit_price' => 310.00,
            ],
            [
                'name' => 'Cleanqo House Blend Commercial Liquid Detergent (20L Carboy)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 8,
                'unit' => 'carboys',
                'min_stock_alert' => 3,
                'unit_price' => 1150.00,
            ],
            [
                'name' => 'Champion Infinity Liquid Detergent (Gallon)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 22,
                'unit' => 'gallons',
                'min_stock_alert' => 6,
                'unit_price' => 290.00,
            ],
            [
                'name' => 'Pride All-Day Fresh Commercial Liquid Detergent (Gallon)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 5,
                'unit' => 'gallons',
                'min_stock_alert' => 8,
                'unit_price' => 260.00,
            ],
            [
                'name' => 'Perwoll Renew Black & Dark Fiber Liquid (1.5L)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 12,
                'unit' => 'bottles',
                'min_stock_alert' => 4,
                'unit_price' => 340.00,
            ],
            [
                'name' => 'Woolite Extra Delicates Care Liquid (1L)',
                'category' => SupplyCategory::DETERGENT,
                'stock' => 0,
                'unit' => 'bottles',
                'min_stock_alert' => 4,
                'unit_price' => 285.00,
            ],

            // Fabric Softeners & Conditioners
            [
                'name' => 'Downy Professional Mystique Concentrate (Commercial 4L)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 24,
                'unit' => 'bottles',
                'min_stock_alert' => 8,
                'unit_price' => 490.00,
            ],
            [
                'name' => 'Downy Sunrise Fresh Anti-Bacterial Fabric Softener (Gallon)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 31,
                'unit' => 'gallons',
                'min_stock_alert' => 10,
                'unit_price' => 450.00,
            ],
            [
                'name' => 'Downy Passion Sweet Floral Softener (Gallon)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 18,
                'unit' => 'gallons',
                'min_stock_alert' => 6,
                'unit_price' => 435.00,
            ],
            [
                'name' => 'Surf Fabric Conditioner Blossom Fresh (Gallon)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 26,
                'unit' => 'gallons',
                'min_stock_alert' => 8,
                'unit_price' => 320.00,
            ],
            [
                'name' => 'Comfort Professional Intense Fresh Fabric Softener (5L)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 14,
                'unit' => 'bottles',
                'min_stock_alert' => 5,
                'unit_price' => 460.00,
            ],
            [
                'name' => 'Cleanqo Silky Soft Hypoallergenic Fabric Conditioner (20L Carboy)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 6,
                'unit' => 'carboys',
                'min_stock_alert' => 3,
                'unit_price' => 980.00,
            ],
            [
                'name' => 'Soft & Fragrant Commercial Fabcon Pink Blossom (Gallon)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 3,
                'unit' => 'gallons',
                'min_stock_alert' => 6,
                'unit_price' => 220.00,
            ],
            [
                'name' => 'Downy Expert for Indoor Dry (Gallon)',
                'category' => SupplyCategory::SOFTENER,
                'stock' => 17,
                'unit' => 'gallons',
                'min_stock_alert' => 5,
                'unit_price' => 465.00,
            ],

            // Bleach & Sanitizers
            [
                'name' => 'Zonrox Color-Safe Bleach Original (Gallon)',
                'category' => SupplyCategory::BLEACH,
                'stock' => 16,
                'unit' => 'gallons',
                'min_stock_alert' => 6,
                'unit_price' => 340.00,
            ],
            [
                'name' => 'Zonrox Lemon Disinfecting Bleach (Gallon)',
                'category' => SupplyCategory::BLEACH,
                'stock' => 29,
                'unit' => 'gallons',
                'min_stock_alert' => 8,
                'unit_price' => 215.00,
            ],
            [
                'name' => 'Clorox Regular Liquid Bleach Disinfectant (Gallon)',
                'category' => SupplyCategory::BLEACH,
                'stock' => 21,
                'unit' => 'gallons',
                'min_stock_alert' => 6,
                'unit_price' => 265.00,
            ],
            [
                'name' => 'Oxy-Bleach Oxygen Powder Color Brightener (5kg Tub)',
                'category' => SupplyCategory::BLEACH,
                'stock' => 4,
                'unit' => 'tubs',
                'min_stock_alert' => 5,
                'unit_price' => 580.00,
            ],
            [
                'name' => 'Cleanqo Quat-Based Anti-Microbial Laundry Sanitizer (Gallon)',
                'category' => SupplyCategory::BLEACH,
                'stock' => 11,
                'unit' => 'gallons',
                'min_stock_alert' => 4,
                'unit_price' => 480.00,
            ],
            [
                'name' => 'Hydrogen Peroxide 50% Technical Grade (5L)',
                'category' => SupplyCategory::BLEACH,
                'stock' => 7,
                'unit' => 'bottles',
                'min_stock_alert' => 3,
                'unit_price' => 650.00,
            ],
            [
                'name' => 'Green Cross 70% Isopropyl Alcohol Commercial Sanitizer (Gallon)',
                'category' => SupplyCategory::BLEACH,
                'stock' => 15,
                'unit' => 'gallons',
                'min_stock_alert' => 5,
                'unit_price' => 420.00,
            ],
            [
                'name' => 'Zonrox Floral Scent Bleach (Gallon)',
                'category' => SupplyCategory::BLEACH,
                'stock' => 0,
                'unit' => 'gallons',
                'min_stock_alert' => 5,
                'unit_price' => 225.00,
            ],

            // Stain Removers & Boosters
            [
                'name' => 'Vanish Oxi Action Fabric Stain Remover Powder (1kg Tub)',
                'category' => SupplyCategory::STAIN_REMOVER,
                'stock' => 14,
                'unit' => 'tubs',
                'min_stock_alert' => 5,
                'unit_price' => 245.00,
            ],
            [
                'name' => 'Vanish Oxi Action Crystal White Powder (1kg Tub)',
                'category' => SupplyCategory::STAIN_REMOVER,
                'stock' => 11,
                'unit' => 'tubs',
                'min_stock_alert' => 4,
                'unit_price' => 260.00,
            ],
            [
                'name' => 'Shout Advanced Tough Stain Spray Booster (500ml)',
                'category' => SupplyCategory::STAIN_REMOVER,
                'stock' => 18,
                'unit' => 'bottles',
                'min_stock_alert' => 6,
                'unit_price' => 275.00,
            ],
            [
                'name' => 'Oxalic Acid Powder (Rust & Yellowing Stain Remover, 1kg pack)',
                'category' => SupplyCategory::STAIN_REMOVER,
                'stock' => 2,
                'unit' => 'packs',
                'min_stock_alert' => 5,
                'unit_price' => 110.00,
            ],
            [
                'name' => 'Baking Soda Sodium Bicarbonate Laundry Booster (5kg Bag)',
                'category' => SupplyCategory::STAIN_REMOVER,
                'stock' => 9,
                'unit' => 'packs',
                'min_stock_alert' => 3,
                'unit_price' => 280.00,
            ],
            [
                'name' => 'Fels-Naptha Heavy Duty Laundry Stain Pre-Treat Bar',
                'category' => SupplyCategory::STAIN_REMOVER,
                'stock' => 25,
                'unit' => 'pieces',
                'min_stock_alert' => 8,
                'unit_price' => 95.00,
            ],
            [
                'name' => 'Cleanqo Enzyme Blood & Grease Remover Solution (1L)',
                'category' => SupplyCategory::STAIN_REMOVER,
                'stock' => 13,
                'unit' => 'bottles',
                'min_stock_alert' => 4,
                'unit_price' => 320.00,
            ],
            [
                'name' => 'Rust-Go Commercial Iron & Mineral Stain Remover (500ml)',
                'category' => SupplyCategory::STAIN_REMOVER,
                'stock' => 0,
                'unit' => 'bottles',
                'min_stock_alert' => 3,
                'unit_price' => 380.00,
            ],

            // Packaging & Bags
            [
                'name' => 'Biodegradable Plastic Laundry Bags (Medium - 15kg, 100pcs/pack)',
                'category' => SupplyCategory::PACKAGING,
                'stock' => 45,
                'unit' => 'packs',
                'min_stock_alert' => 10,
                'unit_price' => 180.00,
            ],
            [
                'name' => 'Biodegradable Plastic Laundry Bags (Large Comforter Size, 50pcs/pack)',
                'category' => SupplyCategory::PACKAGING,
                'stock' => 32,
                'unit' => 'packs',
                'min_stock_alert' => 8,
                'unit_price' => 165.00,
            ],
            [
                'name' => 'Clear Polyethylene Garment Cover Dry Clean Rolls (500m Roll)',
                'category' => SupplyCategory::PACKAGING,
                'stock' => 4,
                'unit' => 'rolls',
                'min_stock_alert' => 2,
                'unit_price' => 850.00,
            ],
            [
                'name' => 'Heavy Duty Nylon Mesh Laundry Washing Bags (Fine Mesh, 60x60cm)',
                'category' => SupplyCategory::PACKAGING,
                'stock' => 38,
                'unit' => 'pieces',
                'min_stock_alert' => 10,
                'unit_price' => 65.00,
            ],
            [
                'name' => 'Heavy Duty Coarse Mesh Delicates Wash Net (40x50cm)',
                'category' => SupplyCategory::PACKAGING,
                'stock' => 5,
                'unit' => 'pieces',
                'min_stock_alert' => 10,
                'unit_price' => 45.00,
            ],
            [
                'name' => 'Heavy Duty Plastic Clothes Hangers (Set of 12 pcs)',
                'category' => SupplyCategory::PACKAGING,
                'stock' => 24,
                'unit' => 'packs',
                'min_stock_alert' => 6,
                'unit_price' => 85.00,
            ],
            [
                'name' => 'Self-Adhesive Customer Laundry Tag Labels (Roll of 1000)',
                'category' => SupplyCategory::PACKAGING,
                'stock' => 8,
                'unit' => 'rolls',
                'min_stock_alert' => 3,
                'unit_price' => 220.00,
            ],

            // Other Supplies & Maintenance
            [
                'name' => 'Bounce Outdoor Fresh Fabric Softener Dryer Sheets (160 sheets/box)',
                'category' => SupplyCategory::OTHER,
                'stock' => 19,
                'unit' => 'boxes',
                'min_stock_alert' => 5,
                'unit_price' => 390.00,
            ],
            [
                'name' => 'Snuggle Plus SuperFresh Dryer Sheets (120 sheets/box)',
                'category' => SupplyCategory::OTHER,
                'stock' => 12,
                'unit' => 'boxes',
                'min_stock_alert' => 4,
                'unit_price' => 340.00,
            ],
            [
                'name' => 'Commercial Scale & Descaler Machine Cleaner (5L)',
                'category' => SupplyCategory::OTHER,
                'stock' => 6,
                'unit' => 'bottles',
                'min_stock_alert' => 2,
                'unit_price' => 520.00,
            ],
            [
                'name' => 'Washer Drum Deep Clean Sanitizer Tablets (Pack of 12)',
                'category' => SupplyCategory::OTHER,
                'stock' => 20,
                'unit' => 'packs',
                'min_stock_alert' => 5,
                'unit_price' => 195.00,
            ],
            [
                'name' => 'Scent Booster In-Wash Beads (Fresh Linen, 800g Jar)',
                'category' => SupplyCategory::OTHER,
                'stock' => 16,
                'unit' => 'bottles',
                'min_stock_alert' => 4,
                'unit_price' => 450.00,
            ],
            [
                'name' => 'Thermal Receipt Roll Papers (80mm x 70m, Box of 10 rolls)',
                'category' => SupplyCategory::OTHER,
                'stock' => 9,
                'unit' => 'boxes',
                'min_stock_alert' => 3,
                'unit_price' => 380.00,
            ],
            [
                'name' => 'Heavy Duty Washable Laundry Cart Liner Canvas',
                'category' => SupplyCategory::OTHER,
                'stock' => 7,
                'unit' => 'pieces',
                'min_stock_alert' => 2,
                'unit_price' => 620.00,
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
