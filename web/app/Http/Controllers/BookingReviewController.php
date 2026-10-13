<?php

namespace App\Http\Controllers;

use App\Http\Requests\BookingReview\ListBookingReviewsRequest;
use App\Http\Resources\BookingReviewResource;
use App\Models\Booking;
use App\Models\BookingReview;
use App\Repositories\BookingReview\BookingReviewRepositoryInterface;
use App\Services\Booking\BookingReviewService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BookingReviewController extends Controller
{
    public function __construct(
        private readonly BookingReviewRepositoryInterface $reviewRepo,
        private readonly BookingReviewService $reviewServices,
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

    /**
     * Serve a private review photo through the admin web session.
     */
    public function image(Request $request, Booking $booking, string $image): StreamedResponse
    {
        return $this->reviewServices->image($booking, $request->user(), $image);
    }
}
