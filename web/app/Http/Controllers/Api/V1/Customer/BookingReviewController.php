<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\BookingReview\ListBookingReviewsRequest;
use App\Http\Requests\BookingReview\StoreBookingReviewRequest;
use App\Http\Requests\BookingReview\UpdateBookingReviewRequest;
use App\Http\Resources\BookingReviewResource;
use App\Models\Booking;
use App\Models\BookingReview;
use App\Repositories\BookingReview\BookingReviewRepositoryInterface;
use App\Services\Booking\BookingReviewService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BookingReviewController extends Controller
{
    public function __construct(
        private readonly BookingReviewRepositoryInterface $reviewRepo,
        private readonly BookingReviewService $reviewServices,
    ) {}

    /**
     * Return paginated reviews visible to the current user.
     */
    public function index(ListBookingReviewsRequest $request): JsonResponse
    {
        Gate::authorize('viewOwn', BookingReview::class);

        $reviews = $this->reviewRepo->paginateVisible($request->user(), $request->validated());

        return $this->successResponse([
            'data' => BookingReviewResource::collection($reviews),
            'current_page' => $reviews->currentPage(),
            'last_page' => $reviews->lastPage(),
            'per_page' => $reviews->perPage(),
            'total' => $reviews->total(),
        ], 'Reviews retrieved.');
    }

    /**
     * Return the customer's review of their own booking.
     */
    public function show(Request $request, Booking $booking): JsonResponse
    {
        Gate::forUser($request->user())->authorize('create', [BookingReview::class, $booking]);

        $review = $this->reviewRepo->findForBooking($booking->id);

        return $this->successResponse($review ? new BookingReviewResource($review) : null, 'Review retrieved.');
    }

    /**
     * Serve a private photo to its author or an operational user.
     */
    public function image(Request $request, Booking $booking, string $image): StreamedResponse
    {
        return $this->reviewServices->image($booking, $request->user(), $image);
    }

    /**
     * Submit a booking review and return the updated loyalty balance.
     */
    public function store(StoreBookingReviewRequest $request, Booking $booking): JsonResponse
    {
        Gate::authorize('create', [BookingReview::class, $booking]);

        $result = $this->reviewServices->submit($booking, $request->user(), $request->validated());

        return $this->successResponse([
            'review' => new BookingReviewResource($result['review']),
            'loyalty_points' => $result['loyalty_points'],
        ], $result['created'] ? 'Review submitted.' : 'Review already submitted.', $result['created'] ? 201 : 200);
    }

    /**
     * Update an existing review without issuing another reward.
     */
    public function update(UpdateBookingReviewRequest $request, Booking $booking): JsonResponse
    {
        Gate::authorize('create', [BookingReview::class, $booking]);

        $review = $this->reviewServices->update($booking, $request->user(), $request->validated());

        return $this->successResponse(new BookingReviewResource($review), 'Review updated.');
    }
}
