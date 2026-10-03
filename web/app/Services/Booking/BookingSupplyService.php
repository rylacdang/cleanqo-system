<?php

namespace App\Services\Booking;

use App\Models\Booking;
use App\Repositories\Supply\SupplyRepositoryInterface;
use Illuminate\Validation\ValidationException;

class BookingSupplyService
{
    public function __construct(
        private readonly SupplyRepositoryInterface $supplyRepo
    ) {}

    /**
     * Price requested add-ons without reserving or deducting stock before intake.
     */
    public function quoteItems(array $items): array
    {
        $supplies = $this->supplyRepo->query()->whereIn('id', array_column($items, 'supply_id'))->get()->keyBy('id');

        return array_map(function (array $item) use ($supplies): array {
            $supply = $supplies->get($item['supply_id']);
            if (! $supply || ! is_numeric($item['quantity']) || (int) $item['quantity'] < 1 || (int) $item['quantity'] > 50) {
                throw ValidationException::withMessages(['items' => 'Invalid requested add-ons.']);
            }

            return [
                'supply_id' => $supply->id,
                'supply_name' => $supply->name,
                'quantity' => (int) $item['quantity'],
                'unit_price' => (float) $supply->unit_price,
                'subtotal' => (float) $supply->unit_price * (int) $item['quantity'],
            ];
        }, $items);
    }

    /**
     * Lock supplies, validate stock, deduct stock, and build the booking item rows.
     */
    public function deductForItems(mixed $items): array
    {
        $suppliesAmount = 0.0;
        $itemsToCreate = [];
        $lockedSupplies = collect();

        if (! empty($items) && is_array($items)) {
            $supplyIds = collect($items)
                ->map(fn (array $item): int => (int) ($item['supply_id'] ?? 0))
                ->filter(function (int $supplyId, int $index) use ($items): bool {
                    return $supplyId > 0
                        && (int) ($items[$index]['quantity'] ?? 0) > 0;
                })
                ->unique()
                ->values();

            if ($supplyIds->isNotEmpty()) {
                $lockedSupplies = $this->supplyRepo->query()
                    ->whereIn('id', $supplyIds)
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');
            }

            foreach ($items as $itemData) {
                $supplyId = (int) ($itemData['supply_id'] ?? 0);
                $qty = (int) ($itemData['quantity'] ?? 0);

                if ($supplyId <= 0 || $qty <= 0) {
                    continue;
                }

                $supply = $lockedSupplies->get($supplyId);
                if (! $supply) {
                    throw ValidationException::withMessages(['items' => 'A requested add-on is no longer available.']);
                }

                if ($supply->stock < $qty) {
                    throw ValidationException::withMessages([
                        'items' => ["Insufficient stock for {$supply->name}. Available: {$supply->stock}"],
                    ]);
                }

                $unitPrice = (float) $supply->unit_price;
                $subtotal = $unitPrice * $qty;
                $suppliesAmount += $subtotal;

                $this->supplyRepo->update($supply, [
                    'stock' => $supply->stock - $qty,
                ]);

                $itemsToCreate[] = [
                    'supply_id' => $supply->id,
                    'supply_name' => $supply->name,
                    'quantity' => $qty,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                ];
            }
        }

        return [
            'items' => $itemsToCreate,
            'amount' => $suppliesAmount,
        ];
    }

    /**
     * Restore inventory stock for the supplies attached to a booking.
     */
    public function restockForBooking(Booking $booking): void
    {
        $booking->loadMissing('items.supply');

        $restockBySupply = [];
        foreach ($booking->items as $item) {
            if ($item->supply_id && $item->supply) {
                $restockBySupply[$item->supply_id] = ($restockBySupply[$item->supply_id] ?? 0) + $item->quantity;
            }
        }

        if ($restockBySupply !== []) {
            $supplies = $this->supplyRepo->query()
                ->whereIn('id', array_keys($restockBySupply))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($restockBySupply as $supplyId => $quantity) {
                $supply = $supplies->get($supplyId);
                if ($supply) {
                    $this->supplyRepo->update($supply, [
                        'stock' => $supply->stock + $quantity,
                    ]);
                }
            }
        }
    }
}
