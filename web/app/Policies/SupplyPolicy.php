<?php

namespace App\Policies;

use App\Models\Supply;
use App\Models\User;

class SupplyPolicy extends BasePolicy
{
    /**
     * Determine whether the user can view the list of supplies.
     */
    public function viewAny(User $user): bool
    {
        return $user->isAdmin() || $user->isStaff();
    }

    /**
     * Determine whether the user can view a specific supply.
     */
    public function view(User $user, Supply $supply): bool
    {
        return $user->isAdmin() || $user->isStaff();
    }

    /**
     * Determine whether the user can create supplies.
     */
    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine whether the user can update a supply item.
     */
    public function update(User $user, Supply $supply): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine whether the user can delete a supply item.
     */
    public function delete(User $user, Supply $supply): bool
    {
        return $user->isAdmin();
    }
}
