<?php

namespace App\Policies;

use App\Models\User;

abstract class BasePolicy
{
    /**
     * Perform pre-authorization checks before any other policy methods.
     */
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return null;
    }

    /**
     * Check if user is an administrator.
     */
    protected function isAdmin(User $user): bool
    {
        return $user->isAdmin();
    }

    /**
     * Check if user is a staff member.
     */
    protected function isStaff(User $user): bool
    {
        return $user->isStaff();
    }

    /**
     * Check if user is a customer.
     */
    protected function isCustomer(User $user): bool
    {
        return $user->isCustomer();
    }
}
