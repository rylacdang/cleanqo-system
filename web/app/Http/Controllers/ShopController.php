<?php

namespace App\Http\Controllers;

use App\Http\Requests\Booking\ReviewPickupRequest;
use App\Http\Resources\BookingResource;
use App\Http\Resources\ShopStatusResource;
use App\Models\Booking;
use App\Repositories\Shop\ShopRepositoryInterface;
use App\Services\ShopService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ShopController extends Controller
{
    public function __construct(
        private readonly ShopRepositoryInterface $shopRepo,
        private readonly ShopService $shopServices,
    ) {}

    /**
     * Read shop availability.
     */
    public function status(Request $request): ShopStatusResource|RedirectResponse
    {
        $state = $this->shopRepo->status();

        if ($request->is('api/*') || $request->expectsJson()) {
            return new ShopStatusResource($state);
        }

        return back();
    }

    /**
     * Pause shop operations.
     */
    public function close(Request $request): ShopStatusResource|RedirectResponse
    {
        Gate::authorize('manage-shop');

        $state = $this->shopServices->close($request->user()->id);

        if ($request->is('api/*') || $request->expectsJson()) {
            return new ShopStatusResource($state);
        }

        return back();
    }

    /**
     * Resume shop operations.
     */
    public function reopen(Request $request): ShopStatusResource|RedirectResponse
    {
        Gate::authorize('manage-shop');

        $state = $this->shopServices->reopen($request->user()->id);

        if ($request->is('api/*') || $request->expectsJson()) {
            return new ShopStatusResource($state);
        }

        return back();
    }

    /**
     * Confirm or revise an interrupted booking pickup estimate.
     */
    public function reviewPickup(ReviewPickupRequest $request, Booking $booking): BookingResource|RedirectResponse
    {
        $updated = $this->shopServices->reviewPickup($booking, $request->validated('estimated_pickup_at'), $request->user());

        if ($request->is('api/*') || $request->expectsJson()) {
            return new BookingResource($updated);
        }

        return back();
    }
}
