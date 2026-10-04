<?php

namespace App\Repositories\BookingReview;

use App\Models\BookingReview;
use App\Models\User;
use App\Repositories\Base\BaseRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class BookingReviewRepository extends BaseRepository implements BookingReviewRepositoryInterface
{
    public function __construct(BookingReview $review)
    {
        parent::__construct($review);
    }

    public function paginateVisible(User $user, array $filters): LengthAwarePaginator
    {
        return $this->query()
            ->with(['booking:id,booking_code', 'customer:id,name', 'loyaltyTransaction'])
            ->when($user->isCustomer(), fn (Builder $query) => $query->where('customer_id', $user->id))
            ->when($filters['booking_id'] ?? null, fn (Builder $query, int $id) => $query->where('booking_id', $id))
            ->when($filters['rating'] ?? null, fn (Builder $query, int $rating) => $query->where('rating', $rating))
            ->latest('id')
            ->paginate(max(1, min((int) ($filters['per_page'] ?? 15), 100)))
            ->withQueryString();
    }

    public function findForBooking(int $bookingId): ?BookingReview
    {
        return $this->query()
            ->with(['booking:id,booking_code', 'customer:id,name', 'loyaltyTransaction'])
            ->where('booking_id', $bookingId)
            ->first();
    }
}
