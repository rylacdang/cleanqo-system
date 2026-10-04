<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Http\Controllers\Controller;
use App\Http\Requests\BookingReview\ListBookingReviewsRequest;
use App\Http\Resources\BookingReviewResource;
use App\Models\BookingReview;
use App\Repositories\BookingReview\BookingReviewRepositoryInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class BookingReviewController extends Controller
{
    public function __construct(
        private readonly BookingReviewRepositoryInterface $reviewRepo,
    ) {}

    /**
     * Return paginated booking reviews for staff.
     */
    public function __invoke(ListBookingReviewsRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', BookingReview::class);

        $reviews = $this->reviewRepo->paginateVisible($request->user(), $request->validated());

        return $this->successResponse([
            'data' => BookingReviewResource::collection($reviews),
            'current_page' => $reviews->currentPage(),
            'last_page' => $reviews->lastPage(),
            'per_page' => $reviews->perPage(),
            'total' => $reviews->total(),
        ], 'Reviews retrieved.');
    }
}
