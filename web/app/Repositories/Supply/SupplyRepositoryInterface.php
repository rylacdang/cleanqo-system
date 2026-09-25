<?php

namespace App\Repositories\Supply;

use App\Models\Supply;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface SupplyRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated supplies with applied filters.
     */
    public function paginateSupplies(int $perPage = 10, ?string $search = null, ?string $category = null, ?string $status = null): LengthAwarePaginator;

    /**
     * Get count of supplies currently in low stock.
     */
    public function getLowStockCount(): int;

    /**
     * Get count of supplies currently out of stock.
     */
    public function getOutOfStockCount(): int;

    /**
     * Get all active inventory supplies currently in stock.
     */
    public function getInStockSupplies(): Collection;

    /**
     * Find and lock a supply record for atomic inventory updates.
     */
    public function findForUpdate(int $id): ?Supply;

    /**
     * Get daily consumption aggregates for all (or one) supply from booking items.
     */
    public function getConsumptionHistory(int $days = 90, ?int $supplyId = null): Collection;

    /**
     * Get supply inventory data for AI forecasting.
     */
    public function getSuppliesForForecasting(?int $supplyId = null): Collection;
}
