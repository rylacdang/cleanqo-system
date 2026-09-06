<?php

namespace App\Models;

use App\Enums\SupplyCategory;
use App\Policies\SupplyPolicy;
use Database\Factories\SupplyFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property SupplyCategory $category
 * @property int $stock
 * @property string $unit
 * @property int $min_stock_alert
 * @property string|float $unit_price
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'category', 'stock', 'unit', 'min_stock_alert', 'unit_price'])]
#[UsePolicy(SupplyPolicy::class)]
class Supply extends Model
{
    /** @use HasFactory<SupplyFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'category' => SupplyCategory::class,
            'stock' => 'integer',
            'min_stock_alert' => 'integer',
            'unit_price' => 'decimal:2',
        ];
    }

    /**
     * Check if the supply is in low stock.
     */
    protected function isLowStock(): Attribute
    {
        return Attribute::get(
            fn () => $this->stock > 0 && $this->stock <= $this->min_stock_alert
        );
    }

    /**
     * Check if the supply is out of stock.
     */
    protected function isOutOfStock(): Attribute
    {
        return Attribute::get(
            fn () => $this->stock <= 0
        );
    }

    /**
     * Get human-readable stock status label.
     */
    protected function statusLabel(): Attribute
    {
        return Attribute::get(function () {
            if ($this->stock <= 0) {
                return 'Out of Stock';
            }

            if ($this->stock <= $this->min_stock_alert) {
                return 'Low Stock';
            }

            return 'In Stock';
        });
    }

    /**
     * Booking line items that purchased this supply.
     */
    public function bookingItems(): HasMany
    {
        return $this->hasMany(BookingItem::class);
    }
}
