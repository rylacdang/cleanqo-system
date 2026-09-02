<?php

namespace App\Repositories\Employee;

use App\Enums\Role;
use App\Models\User;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class EmployeeRepository extends BaseRepository implements EmployeeRepositoryInterface
{
    public function __construct(User $user)
    {
        parent::__construct($user);
    }

    public function paginateEmployees(int $perPage = 10, ?string $search = null): LengthAwarePaginator
    {
        return $this->query()
            ->where('role', Role::EMPLOYEE)
            ->when($search, function (Builder $query, string $term) {
                $query->where(function (Builder $q) use ($term) {
                    $q->where('name', 'like', "%{$term}%")
                        ->orWhere('email', 'like', "%{$term}%");
                });
            })
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }
}
