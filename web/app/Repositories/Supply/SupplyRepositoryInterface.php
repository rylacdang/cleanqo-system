<?php

namespace App\Repositories\Supply;

use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface SupplyRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated supplies filtered by optional search query and category.
     */
    public function paginateSupplies(int $perPage = 10, ?string $search = null, ?string $category = null, ?string $status = null): LengthAwarePaginator;

    /**
     * Get count of supplies currently in low stock or out of stock.
     */
    public function getLowStockCount(): int;

    /**
     * Get count of supplies currently out of stock.
     */
    public function getOutOfStockCount(): int;
}
