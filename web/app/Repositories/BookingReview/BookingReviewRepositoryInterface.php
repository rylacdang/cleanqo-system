<?php

namespace App\Repositories\BookingReview;

use App\Models\BookingReview;
use App\Models\User;
use App\Repositories\Base\BaseRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface BookingReviewRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Get reviews visible to the current user.
     */
    public function paginateVisible(User $user, array $filters): LengthAwarePaginator;

    /**
     * Get the review and its display details for a booking.
     */
    public function findForBooking(int $bookingId): ?BookingReview;
}
