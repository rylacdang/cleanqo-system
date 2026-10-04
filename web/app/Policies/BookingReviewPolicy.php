<?php

namespace App\Policies;

use App\Models\Booking;
use App\Models\BookingReview;
use App\Models\User;

class BookingReviewPolicy
{
    /**
     * Allow authenticated customers and operational users to read reviews.
     */
    public function viewAny(User $user): bool
    {
        return $user->isCustomer() || $user->isStaff() || $user->isAdmin();
    }

    /**
     * Allow customers to read their own review list.
     */
    public function viewOwn(User $user): bool
    {
        return $user->isCustomer();
    }

    /**
     * Allow only customers to review their own bookings.
     */
    public function create(User $user, Booking $booking): bool
    {
        return $user->isCustomer() && $booking->customer_id === $user->id;
    }

    /**
     * Allow only the customer who wrote the review to edit it.
     */
    public function update(User $user, BookingReview $review): bool
    {
        return $user->isCustomer() && $review->customer_id === $user->id;
    }
}
