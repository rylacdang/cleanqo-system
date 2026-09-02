<?php

namespace App\Repositories\Customer;

use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface CustomerRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated customers filtered by optional search query.
     */
    public function paginateCustomers(int $perPage = 10, ?string $search = null): LengthAwarePaginator;
}
