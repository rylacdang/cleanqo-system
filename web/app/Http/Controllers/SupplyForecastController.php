<?php

namespace App\Http\Controllers;

use App\Http\Resources\SupplyForecastResource;
use App\Models\Supply;
use App\Services\SupplyForecastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class SupplyForecastController extends Controller
{
    public function __construct(
        private readonly SupplyForecastService $forecastService,
    ) {}

    /**
     * Generate AI-powered supply restock forecast.
     */
    public function __invoke(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Supply::class);

        $supplyId = $request->integer('supply_id') ?: null;

        $forecast = $this->forecastService->generateForecast($supplyId);

        return $this->successResponse(SupplyForecastResource::make($forecast), 'Supply forecast generated successfully.');
    }
}
