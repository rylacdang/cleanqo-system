<?php

namespace App\Policies;

use App\Models\Machine;
use App\Models\User;

class MachinePolicy extends BasePolicy
{
    /**
     * Determine whether the user can view the list of machines.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can view a specific machine.
     */
    public function view(User $user, Machine $machine): bool
    {
        return true;
    }

    /**
     * Determine whether the user can create machines.
     */
    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine whether the user can update a machine's specifications.
     */
    public function update(User $user, Machine $machine): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine whether the user can adjust machine operational status.
     */
    public function updateStatus(User $user, Machine $machine): bool
    {
        return $user->isAdmin() || $user->isStaff();
    }

    /**
     * Determine whether the user can view operational activity logs.
     */
    public function viewLogs(User $user): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine whether the user can delete a machine.
     */
    public function delete(User $user, Machine $machine): bool
    {
        return $user->isAdmin();
    }
}
