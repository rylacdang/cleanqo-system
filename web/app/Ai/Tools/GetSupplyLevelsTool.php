<?php

namespace App\Ai\Tools;

use App\Models\Supply;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class GetSupplyLevelsTool implements Tool
{
    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Get current supply inventory levels and stock status. Staff only. Use when staff asks about detergent, softener, or other supply stock.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        $supplies = Supply::query()->orderBy('name')->get([
            'id', 'name', 'category', 'stock', 'unit', 'min_stock_alert', 'unit_price',
        ]);

        return (string) json_encode([
            'total_supplies' => $supplies->count(),
            'low_stock_count' => $supplies->filter(fn (Supply $s) => $s->stock <= $s->min_stock_alert)->count(),
            'supplies' => $supplies->map(fn (Supply $s) => [
                'name' => $s->name,
                'category' => $s->category->value,
                'stock' => $s->stock,
                'unit' => $s->unit,
                'unit_price' => 'P'.number_format((float) $s->unit_price, 2),
                'min_stock_alert' => $s->min_stock_alert,
                'is_low' => $s->stock <= $s->min_stock_alert,
                'is_out_of_stock' => $s->stock <= 0,
            ])->all(),
        ]);
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [];
    }
}
