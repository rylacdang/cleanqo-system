<?php

namespace App\Http\Resources;

use App\Models\Supply;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Supply
 */
class SupplyResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'category' => $this->category->value,
            'category_label' => $this->category->label(),
            'stock' => $this->stock,
            'unit' => $this->unit,
            'min_stock_alert' => $this->min_stock_alert,
            'unit_price' => (float) $this->unit_price,
            'unit_price_formatted' => '₱'.number_format((float) $this->unit_price, 2),
            'is_low_stock' => $this->is_low_stock,
            'is_out_of_stock' => $this->is_out_of_stock,
            'status' => $this->is_out_of_stock ? 'out_of_stock' : ($this->is_low_stock ? 'low_stock' : 'in_stock'),
            'status_label' => $this->status_label,
            'created_at' => $this->created_at?->toIso8601String(),
            'created_at_formatted' => $this->created_at?->format('M d, Y'),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
