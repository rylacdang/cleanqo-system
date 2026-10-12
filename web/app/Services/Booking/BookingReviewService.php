<?php

namespace App\Services\Booking;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\BookingReview;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\BookingReview\BookingReviewRepositoryInterface;
use App\Services\LoyaltyService;
use App\Services\OperationService;
use Illuminate\Support\Facades\Gate;

class BookingReviewService
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly BookingReviewRepositoryInterface $reviewRepo,
        private readonly LoyaltyService $loyaltyServices,
        private readonly OperationService $operationServices,
    ) {}

    /**
     * Save a first review and its reward together, including during a pause.
     */
    public function submit(Booking $booking, User $actor, array $data): array
    {
        return $this->operationServices->transaction(function () use ($booking, $actor, $data): array {
            $locked = $this->eligibleBooking($booking, $actor);
            $review = $this->reviewRepo->findForBooking($locked->id);
            $created = $review === null;

            if ($created) {
                $this->reviewRepo->create([
                    'booking_id' => $locked->id,
                    'customer_id' => $actor->id,
                    'rating' => $data['rating'],
                    'comment' => $this->normalizeComment($data['comment'] ?? null),
                ]);
            }

            $balance = $this->loyaltyServices->awardBookingReview($locked, $actor);

            return [
                'review' => $this->reviewRepo->findForBooking($locked->id),
                'loyalty_points' => $balance,
                'created' => $created,
            ];
        }, allowPaused: true);
    }

    /**
     * Edit the customer's existing review without awarding more points.
     */
    public function update(Booking $booking, User $actor, array $data): BookingReview
    {
        return $this->operationServices->transaction(function () use ($booking, $actor, $data): BookingReview {
            $locked = $this->eligibleBooking($booking, $actor);
            $review = $this->reviewRepo->findForBooking($locked->id);

            abort_unless($review, 404, 'Review not found.');

            Gate::forUser($actor)->authorize('update', $review);

            $this->reviewRepo->update($review, [
                'rating' => $data['rating'],
                'comment' => $this->normalizeComment($data['comment'] ?? null),
            ]);

            return $this->reviewRepo->findForBooking($locked->id);
        }, allowPaused: true);
    }

    /**
     * Lock the booking and verify the customer can review a completed, paid order.
     */
    private function eligibleBooking(Booking $booking, User $actor): Booking
    {
        $locked = $this->bookingRepo->findForUpdate($booking->id);

        abort_unless($locked, 404, 'Booking not found.');

        Gate::forUser($actor)->authorize('create', [BookingReview::class, $locked]);

        abort_unless($locked->status === BookingStatus::COMPLETED && $locked->payment_status === 'paid', 422, 'Only completed and paid bookings can be reviewed.');

        return $locked;
    }

    /**
     * Trim the review comment and store an empty comment as null.
     */
    private function normalizeComment(?string $comment): ?string
    {
        $comment = trim($comment ?? '');

        return $comment === '' ? null : $comment;
    }
}
