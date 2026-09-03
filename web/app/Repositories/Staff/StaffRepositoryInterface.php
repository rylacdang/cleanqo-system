<?php

namespace App\Repositories\Staff;

use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface StaffRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated staff filtered by optional search query.
     */
    public function paginateStaff(int $perPage = 10, ?string $search = null): LengthAwarePaginator;
}
