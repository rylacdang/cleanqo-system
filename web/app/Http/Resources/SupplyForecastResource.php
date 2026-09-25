<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SupplyForecastResource extends JsonResource
{
    /**
     * Transform the forecast data into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $forecasts = $this->resource['forecasts'] ?? [];
        $summary = $this->resource['summary'] ?? '';

        return [
            'forecasts' => collect($forecasts)->map(fn (array|object $item) => [
                'supply_id' => data_get($item, 'supply_id'),
                'supply_name' => data_get($item, 'supply_name'),
                'category' => data_get($item, 'category'),
                'current_stock' => (int) data_get($item, 'current_stock'),
                'unit' => data_get($item, 'unit'),
                'min_stock_alert' => (int) data_get($item, 'min_stock_alert'),
                'avg_daily_usage' => round((float) data_get($item, 'avg_daily_usage', 0), 2),
                'estimated_days_until_stockout' => data_get($item, 'estimated_days_until_stockout') !== null
                    ? round((float) data_get($item, 'estimated_days_until_stockout'), 1)
                    : null,
                'recommended_restock_date' => data_get($item, 'recommended_restock_date'),
                'suggested_restock_quantity' => data_get($item, 'suggested_restock_quantity') !== null
                    ? (int) data_get($item, 'suggested_restock_quantity')
                    : null,
                'urgency' => data_get($item, 'urgency'),
                'recommendation' => data_get($item, 'recommendation'),
            ])->all(),
            'summary' => $summary,
            'generated_at' => now()->toIso8601String(),
        ];
    }
}
