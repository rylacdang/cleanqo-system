<?php

namespace App\Repositories\Employee;

use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface EmployeeRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated employees filtered by optional search query.
     */
    public function paginateEmployees(int $perPage = 10, ?string $search = null): LengthAwarePaginator;
}
