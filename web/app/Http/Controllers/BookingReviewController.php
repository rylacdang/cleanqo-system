<?php

namespace App\Http\Controllers;

use App\Http\Requests\BookingReview\ListBookingReviewsRequest;
use App\Http\Resources\BookingReviewResource;
use App\Models\BookingReview;
use App\Repositories\BookingReview\BookingReviewRepositoryInterface;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BookingReviewController extends Controller
{
    public function __construct(
        private readonly BookingReviewRepositoryInterface $reviewRepo,
    ) {}

    /**
     * Display the admin's paginated booking reviews.
     */
    public function __invoke(ListBookingReviewsRequest $request): Response
    {
        Gate::authorize('viewAny', BookingReview::class);

        $filters = $request->validated();
        $reviews = $this->reviewRepo->paginateVisible($request->user(), $filters);

        return Inertia::render('reviews/index', [
            'reviews' => BookingReviewResource::collection($reviews),
            'filters' => [
                'booking_id' => $filters['booking_id'] ?? null,
                'rating' => $filters['rating'] ?? null,
            ],
        ]);
    }
}
