<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\SupplyResource;
use App\Models\Booking;
use App\Repositories\Supply\SupplyRepositoryInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class SupplyController extends Controller
{
    public function __construct(
        private readonly SupplyRepositoryInterface $supplyRepo
    ) {}

    /**
     * Retrieve available in-stock retail supplies for booking add-ons.
     */
    public function __invoke(Request $request): JsonResponse
    {
        Gate::authorize('create', Booking::class);

        $supplies = $this->supplyRepo->getInStockSupplies();

        return $this->successResponse(
            SupplyResource::collection($supplies),
            'Supplies retrieved successfully.'
        );
    }
}
