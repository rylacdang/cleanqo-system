<?php

namespace App\Repositories\Supply;

use App\Models\BookingItem;
use App\Models\Supply;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class SupplyRepository extends BaseRepository implements SupplyRepositoryInterface
{
    public function __construct(Supply $supply)
    {
        parent::__construct($supply);
    }

    public function paginateSupplies(int $perPage = 10, ?string $search = null, ?string $category = null, ?string $status = null): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        return $this->query()
            ->when($search, function (Builder $query, string $term) {
                $query->where('name', 'like', "%{$term}%");
            })
            ->when($category, function (Builder $query, string $cat) {
                $query->where('category', $cat);
            })
            ->when($status === 'low_stock', function (Builder $query) {
                $query->whereColumn('stock', '<=', 'min_stock_alert')
                    ->where('stock', '>', 0);
            })
            ->when($status === 'out_of_stock', function (Builder $query) {
                $query->where('stock', '<=', 0);
            })
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function getLowStockCount(): int
    {
        return $this->query()
            ->whereColumn('stock', '<=', 'min_stock_alert')
            ->where('stock', '>', 0)
            ->count();
    }

    public function getOutOfStockCount(): int
    {
        return $this->query()
            ->where('stock', '<=', 0)
            ->count();
    }

    public function getInStockSupplies(): Collection
    {
        return $this->query()
            ->where('stock', '>', 0)
            ->orderBy('category')
            ->orderBy('name')
            ->get();
    }

    public function findForUpdate(int $id): ?Supply
    {
        return $this->query()->lockForUpdate()->find($id);
    }

    public function getConsumptionHistory(int $days = 90, ?int $supplyId = null): Collection
    {
        return BookingItem::query()
            ->join('bookings', 'booking_items.booking_id', '=', 'bookings.id')
            ->where('bookings.created_at', '>=', now()->subDays($days))
            ->when($supplyId, fn (Builder $q, int $id) => $q->where('booking_items.supply_id', $id))
            ->whereNotNull('booking_items.supply_id')
            ->selectRaw('
                booking_items.supply_id,
                DATE(bookings.created_at) as consumption_date,
                SUM(booking_items.quantity) as total_quantity
            ')
            ->groupBy('booking_items.supply_id', 'consumption_date')
            ->orderBy('consumption_date')
            ->get();
    }

    public function getSuppliesForForecasting(?int $supplyId = null): Collection
    {
        return $this->query()
            ->when($supplyId, fn (Builder $q, int $id) => $q->where('id', $id))
            ->get(['id', 'name', 'category', 'stock', 'unit', 'min_stock_alert', 'unit_price']);
    }
}
