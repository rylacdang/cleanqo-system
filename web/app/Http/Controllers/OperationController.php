<?php

namespace App\Http\Controllers;

use App\Http\Requests\Booking\ReviewPickupRequest;
use App\Http\Resources\BookingResource;
use App\Http\Resources\OperationStatusResource;
use App\Models\Booking;
use App\Repositories\Operation\OperationRepositoryInterface;
use App\Services\OperationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class OperationController extends Controller
{
    public function __construct(
        private readonly OperationRepositoryInterface $operationRepo,
        private readonly OperationService $operationServices,
    ) {}

    /**
     * Read shop availability.
     */
    public function status(Request $request): OperationStatusResource|RedirectResponse
    {
        $state = $this->operationRepo->status();

        if ($request->is('api/*') || $request->expectsJson()) {
            return new OperationStatusResource($state);
        }

        return back();
    }

    /**
     * Pause shop operations.
     */
    public function close(Request $request): OperationStatusResource|RedirectResponse
    {
        Gate::authorize('manage-operations');

        $state = $this->operationServices->close($request->user()->id);

        if ($request->is('api/*') || $request->expectsJson()) {
            return new OperationStatusResource($state);
        }

        return back();
    }

    /**
     * Resume shop operations.
     */
    public function reopen(Request $request): OperationStatusResource|RedirectResponse
    {
        Gate::authorize('manage-operations');

        $state = $this->operationServices->reopen($request->user()->id);

        if ($request->is('api/*') || $request->expectsJson()) {
            return new OperationStatusResource($state);
        }

        return back();
    }

    /**
     * Confirm or revise an interrupted booking pickup estimate.
     */
    public function reviewPickup(ReviewPickupRequest $request, Booking $booking): BookingResource|RedirectResponse
    {
        $updated = $this->operationServices->reviewPickup($booking, $request->validated('estimated_pickup_at'), $request->user());

        if ($request->is('api/*') || $request->expectsJson()) {
            return new BookingResource($updated);
        }

        return back();
    }
}
