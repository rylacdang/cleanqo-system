<?php

namespace App\Services;

use App\Repositories\Report\ReportRepositoryInterface;
use Carbon\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportService
{
    public function __construct(
        private readonly ReportRepositoryInterface $reportRepo
    ) {}

    /**
     * Compile comprehensive report data for the selected period.
     */
    public function getReportData(array $filters): array
    {
        $period = $filters['period'] ?? '7d';
        [$currentStart, $currentEnd, $previousStart, $previousEnd] = $this->resolveDateRanges(
            $period,
            $filters['start_date'] ?? null,
            $filters['end_date'] ?? null
        );

        // Fetch current period aggregates
        $financial = $this->reportRepo->getFinancialSummary($currentStart, $currentEnd);
        $timeline = $this->reportRepo->getRevenueTrend($currentStart, $currentEnd);
        $operational = $this->reportRepo->getOperationalMetrics($currentStart, $currentEnd);
        $serviceModes = $this->reportRepo->getServiceModeBreakdown($currentStart, $currentEnd);
        $serviceTiers = $this->reportRepo->getServiceTierBreakdown($currentStart, $currentEnd);
        $hourlyPeak = $this->reportRepo->getHourlyPeakDistribution($currentStart, $currentEnd);
        $machineUtilization = $this->reportRepo->getMachineUtilization($currentStart, $currentEnd);
        $staffPerformance = $this->reportRepo->getStaffPerformance($currentStart, $currentEnd);
        $topSupplies = $this->reportRepo->getTopSuppliesSold($currentStart, $currentEnd, 6);

        // Fetch previous period aggregates for comparative growth
        $prevFinancial = $this->reportRepo->getFinancialSummary($previousStart, $previousEnd);
        $prevOperational = $this->reportRepo->getOperationalMetrics($previousStart, $previousEnd);

        // Calculate growth rates
        $growth = [
            'gross_revenue' => $this->calculateGrowthRate($financial['gross_revenue'], $prevFinancial['gross_revenue']),
            'total_bookings' => $this->calculateGrowthRate($operational['total_bookings'], $prevOperational['total_bookings']),
            'total_weight_kg' => $this->calculateGrowthRate($operational['total_weight_kg'], $prevOperational['total_weight_kg']),
            'average_order_value' => $this->calculateGrowthRate($financial['average_order_value'], $prevFinancial['average_order_value']),
        ];

        return [
            'period' => $period,
            'filters' => [
                'start_date' => $currentStart->format('Y-m-d'),
                'end_date' => $currentEnd->format('Y-m-d'),
                'start_formatted' => $currentStart->format('M d, Y'),
                'end_formatted' => $currentEnd->format('M d, Y'),
                'comparison_label' => $this->getComparisonLabel($period, $previousStart, $previousEnd),
            ],
            'financial' => array_merge($financial, ['growth' => $growth['gross_revenue']]),
            'operational' => array_merge($operational, [
                'booking_growth' => $growth['total_bookings'],
                'weight_growth' => $growth['total_weight_kg'],
            ]),
            'growth' => $growth,
            'timeline' => $timeline,
            'service_modes' => $serviceModes,
            'service_tiers' => $serviceTiers,
            'hourly_peak' => $hourlyPeak,
            'machine_utilization' => $machineUtilization,
            'staff_performance' => $staffPerformance,
            'top_supplies' => $topSupplies,
        ];
    }

    /**
     * Stream CSV export of bookings for the filtered period.
     */
    public function exportCsv(array $filters): StreamedResponse
    {
        $period = $filters['period'] ?? '7d';
        [$currentStart, $currentEnd] = $this->resolveDateRanges(
            $period,
            $filters['start_date'] ?? null,
            $filters['end_date'] ?? null
        );

        $bookings = $this->reportRepo->getExportBookings($currentStart, $currentEnd);
        $filename = sprintf('cleanqo-analytics-%s-to-%s.csv', $currentStart->format('Ymd'), $currentEnd->format('Ymd'));

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function () use ($bookings) {
            $handle = fopen('php://output', 'w');

            // Header row
            fputcsv($handle, [
                'Booking Code',
                'Date & Time',
                'Customer Name',
                'Customer Phone',
                'Service Mode',
                'Service Tier',
                'Weight (kg)',
                'Loads Count',
                'Total Amount (PHP)',
                'Payment Status',
                'Payment Method',
                'Workflow Status',
                'Assigned Staff',
                'Assigned Machine',
                'Add-on Supplies',
            ]);

            foreach ($bookings as $booking) {
                $suppliesSummary = $booking->items->map(function ($item) {
                    return sprintf('%dx %s (₱%s)', $item->quantity, $item->supply_name, number_format($item->subtotal, 2));
                })->implode('; ');

                $assignedMachines = array_filter([
                    $booking->assignedWasher ? sprintf('Washer: %s (%s)', $booking->assignedWasher->name, $booking->assignedWasher->code) : null,
                    $booking->assignedDryer ? sprintf('Dryer: %s (%s)', $booking->assignedDryer->name, $booking->assignedDryer->code) : null,
                    (! $booking->assignedWasher && ! $booking->assignedDryer && $booking->assignedMachine)
                        ? sprintf('%s (%s)', $booking->assignedMachine->name, $booking->assignedMachine->code)
                        : null,
                ]);
                $machineSummary = count($assignedMachines) > 0 ? implode('; ', $assignedMachines) : 'None';

                fputcsv($handle, [
                    $booking->booking_code,
                    $booking->created_at->format('Y-m-d H:i'),
                    $booking->customer_name,
                    $booking->customer_phone ?? 'N/A',
                    ucwords(str_replace('_', ' ', $booking->service_mode->value ?? $booking->service_mode)),
                    ucwords(str_replace('_', ' ', $booking->service_type->value ?? $booking->service_type)),
                    $booking->weight_kg,
                    $booking->loads_count,
                    number_format($booking->total_amount, 2, '.', ''),
                    strtoupper($booking->payment_status),
                    strtoupper($booking->payment_method),
                    ucwords(str_replace('_', ' ', $booking->status->value ?? $booking->status)),
                    $booking->assignedStaff?->name ?? 'Unassigned',
                    $machineSummary,
                    $suppliesSummary ?: 'None',
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Resolve date ranges for the current and prior comparative period.
     *
     * @return array{0: Carbon, 1: Carbon, 2: Carbon, 3: Carbon}
     */
    private function resolveDateRanges(string $period, ?string $startDate, ?string $endDate): array
    {
        $now = Carbon::now();

        switch ($period) {
            case 'today':
                $start = Carbon::today()->startOfDay();
                $end = Carbon::today()->endOfDay();
                $prevStart = Carbon::yesterday()->startOfDay();
                $prevEnd = Carbon::yesterday()->endOfDay();
                break;

            case '30d':
                $start = $now->copy()->subDays(29)->startOfDay();
                $end = $now->copy()->endOfDay();
                $prevStart = $now->copy()->subDays(59)->startOfDay();
                $prevEnd = $now->copy()->subDays(30)->endOfDay();
                break;

            case 'month':
                $start = $now->copy()->startOfMonth()->startOfDay();
                $end = $now->copy()->endOfMonth()->endOfDay();
                $prevStart = $now->copy()->subMonth()->startOfMonth()->startOfDay();
                $prevEnd = $now->copy()->subMonth()->endOfMonth()->endOfDay();
                break;

            case 'custom':
                if ($startDate && $endDate) {
                    $start = Carbon::parse($startDate)->startOfDay();
                    $end = Carbon::parse($endDate)->endOfDay();
                    $diffInDays = max(1, $start->diffInDays($end) + 1);
                    $prevStart = $start->copy()->subDays($diffInDays);
                    $prevEnd = $start->copy()->subSecond();
                } else {
                    $start = $now->copy()->subDays(6)->startOfDay();
                    $end = $now->copy()->endOfDay();
                    $prevStart = $now->copy()->subDays(13)->startOfDay();
                    $prevEnd = $now->copy()->subDays(7)->endOfDay();
                }
                break;

            case '7d':
            default:
                $start = $now->copy()->subDays(6)->startOfDay();
                $end = $now->copy()->endOfDay();
                $prevStart = $now->copy()->subDays(13)->startOfDay();
                $prevEnd = $now->copy()->subDays(7)->endOfDay();
                break;
        }

        return [$start, $end, $prevStart, $prevEnd];
    }

    /**
     * Calculate growth rate between current and prior period.
     */
    private function calculateGrowthRate(float $current, float $previous): ?float
    {
        if ($previous == 0.0) {
            return $current > 0 ? 100.0 : 0.0;
        }

        return round((($current - $previous) / $previous) * 100, 1);
    }

    /**
     * Human-friendly label for comparative period.
     */
    private function getComparisonLabel(string $period, Carbon $prevStart, Carbon $prevEnd): string
    {
        return match ($period) {
            'today' => 'vs. yesterday',
            '7d' => 'vs. previous 7 days',
            '30d' => 'vs. previous 30 days',
            'month' => 'vs. previous month',
            default => sprintf('vs. %s - %s', $prevStart->format('M d'), $prevEnd->format('M d')),
        };
    }
}
