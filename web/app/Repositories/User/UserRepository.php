<?php

namespace App\Repositories\User;

use App\Enums\Role;
use App\Models\User;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class UserRepository extends BaseRepository implements UserRepositoryInterface
{
    public function __construct(User $user)
    {
        parent::__construct($user);
    }

    public function paginateByRole(Role $role, int $perPage = 10, ?string $search = null): LengthAwarePaginator
    {
        $perPage = $this->normalizePerPage($perPage);

        return $this->query()
            ->where('role', $role)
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

    public function paginateStaff(int $perPage = 10, ?string $search = null): LengthAwarePaginator
    {
        return $this->paginateByRole(Role::STAFF, $perPage, $search);
    }

    public function paginateCustomers(int $perPage = 10, ?string $search = null): LengthAwarePaginator
    {
        return $this->paginateByRole(Role::CUSTOMER, $perPage, $search);
    }

    public function findByEmail(string $email): ?User
    {
        /** @var User|null */
        return $this->query()
            ->where('email', $email)
            ->first();
    }

    public function getAvailableChatUsers(int $excludeUserId): Collection
    {
        return $this->query()
            ->where('id', '!=', $excludeUserId)
            ->select(['id', 'name', 'email', 'role'])
            ->orderBy('name')
            ->get();
    }

    public function getAdmins(): Collection
    {
        return $this->query()
            ->where('role', Role::ADMIN)
            ->select(['id', 'name', 'email', 'role'])
            ->orderBy('name')
            ->get();
    }
}
