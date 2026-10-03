<?php

namespace App\Policies;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\User;

class BookingPolicy extends BasePolicy
{
    /**
     * Perform pre-authorization checks before any other policy methods.
     */
    public function before(User $user, string $ability): ?bool
    {
        // Prevent admin auto-grant for update and delete abilities.
        if (in_array($ability, ['update', 'delete'])) {
            return null;
        }

        return parent::before($user, $ability);
    }

    /**
     * Determine whether the user can review a delayed pickup estimate.
     */
    public function reviewPickup(User $user, Booking $booking): bool
    {
        return $user->isAdmin() || ($user->isStaff() && $this->view($user, $booking));
    }

    /**
     * Determine whether the user can view the list of bookings.
     */
    public function viewAny(User $user): bool
    {
        return $user->isAdmin() || $user->isStaff() || $user->isCustomer();
    }

    /**
     * Determine whether the user can view a specific booking.
     */
    public function view(User $user, Booking $booking): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        if ($user->isStaff()) {
            return $booking->assigned_staff_id === null || $booking->assigned_staff_id === $user->id;
        }

        if ($user->isCustomer()) {
            return $booking->customer_id === $user->id;
        }

        return false;
    }

    /**
     * Determine whether the user can create a booking.
     */
    public function create(User $user): bool
    {
        return $user->isAdmin() || $user->isStaff() || $user->isCustomer();
    }

    /**
     * Determine whether the user can update a booking status via office portal.
     */
    public function update(User $user, Booking $booking): bool
    {
        return false;
    }

    /**
     * Determine whether the user can delete or cancel a booking.
     */
    public function delete(User $user, Booking $booking): bool
    {
        if (! $user->isAdmin()) {
            return false;
        }

        return $booking->status === BookingStatus::PENDING;
    }

    /**
     * Determine whether the user can cancel a booking.
     */
    public function cancel(User $user, Booking $booking): bool
    {
        return $user->isCustomer() && $booking->customer_id === $user->id;
    }

    /**
     * Determine whether the user can operate machine cycles on a booking.
     */
    public function operate(User $user, Booking $booking): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isStaff() && $booking->assigned_staff_id === $user->id;
    }

    /**
     * Determine whether the staff member can claim an unassigned booking.
     */
    public function claim(User $user, Booking $booking): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isStaff() && $booking->assigned_staff_id === null;
    }

    /**
     * Determine whether the user can assign staff and machine bays to a booking.
     */
    public function assign(User $user, Booking $booking): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine whether the customer can advance a self-service booking.
     */
    public function operateSelfService(User $user, Booking $booking): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isCustomer()
            && $booking->customer_id === $user->id
            && $booking->service_mode->isSelfService();
    }
}
