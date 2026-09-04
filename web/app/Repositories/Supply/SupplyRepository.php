<?php

namespace App\Repositories\Supply;

use App\Models\Supply;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class SupplyRepository extends BaseRepository implements SupplyRepositoryInterface
{
    public function __construct(Supply $supply)
    {
        parent::__construct($supply);
    }

    public function paginateSupplies(
        int $perPage = 10,
        ?string $search = null,
        ?string $category = null,
        ?string $status = null
    ): LengthAwarePaginator {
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
}
