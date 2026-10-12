<?php

namespace App\Http\Controllers;

use App\Http\Requests\Report\ReportFilterRequest;
use App\Services\Report\ReportService;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(
        private readonly ReportService $reportService
    ) {}

    /**
     * Display the analytics and reports dashboard.
     */
    public function index(ReportFilterRequest $request): Response
    {
        $reportData = $this->reportService->getReportData($request->validated());

        return Inertia::render('reports/index', [
            'report' => $reportData,
        ]);
    }

    /**
     * Stream the Excel report export.
     */
    public function export(ReportFilterRequest $request): StreamedResponse
    {
        return $this->reportService->exportExcel($request->validated());
    }
}
