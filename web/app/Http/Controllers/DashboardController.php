<?php

namespace App\Http\Controllers;

use App\Services\DashboardService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardService $dashboardService
    ) {}

    /**
     * Display the main operations dashboard with real-time aggregated metrics.
     */
    public function __invoke(Request $request): Response
    {
        $dashboardData = $this->dashboardService->getDashboardData();

        return Inertia::render('dashboard', [
            'dashboard' => $dashboardData,
        ]);
    }
}
