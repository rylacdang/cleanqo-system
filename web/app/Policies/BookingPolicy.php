<?php

namespace App\Policies;

use App\Models\Booking;
use App\Models\User;

class BookingPolicy
{
    public function view(User $user, Booking $booking): bool
    {
        return $user->isAdmin() || ($user->isStaff()
            && ($booking->assigned_staff_id === null || $booking->assigned_staff_id === $user->id));
    }

    public function operate(User $user, Booking $booking): bool
    {
        return $user->isAdmin() || ($user->isStaff()
            && $booking->assigned_staff_id === $user->id);
    }
}
