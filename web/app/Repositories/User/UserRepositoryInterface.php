<?php

namespace App\Repositories\User;

use App\Enums\Role;
use App\Models\User;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface UserRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get paginated users filtered by role with optional search term.
     */
    public function paginateByRole(Role $role, int $perPage = 10, ?string $search = null): LengthAwarePaginator;

    /**
     * Get paginated staff records with optional search.
     */
    public function paginateStaff(int $perPage = 10, ?string $search = null): LengthAwarePaginator;

    /**
     * Get paginated customer records with optional search.
     */
    public function paginateCustomers(int $perPage = 10, ?string $search = null): LengthAwarePaginator;

    /**
     * Find a user by their email address.
     */
    public function findByEmail(string $email): ?User;
}
