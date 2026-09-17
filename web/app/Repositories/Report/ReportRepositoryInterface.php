<?php

namespace App\Repositories\Report;

use Carbon\Carbon;
use Illuminate\Support\LazyCollection;

interface ReportRepositoryInterface
{
    /**
     * Get high-level financial summary (gross paid revenue, unpaid, AOV, payment methods).
     */
    public function getFinancialSummary(Carbon $start, Carbon $end): array;

    /**
     * Get periodic timeline data for revenue, order count, and laundry weight.
     */
    public function getRevenueTrend(Carbon $start, Carbon $end, string $interval = 'day'): array;

    /**
     * Get operational KPIs (total volume, completed/cancelled count, avg turnaround).
     */
    public function getOperationalMetrics(Carbon $start, Carbon $end): array;

    /**
     * Get service mode breakdown (Drop-off vs Self-service).
     */
    public function getServiceModeBreakdown(Carbon $start, Carbon $end): array;

    /**
     * Get service tier distribution (Wash, Dry, Wash & Dry, Wash/Dry/Fold).
     */
    public function getServiceTierBreakdown(Carbon $start, Carbon $end): array;

    /**
     * Get 24-hour intake rush curve distribution.
     */
    public function getHourlyPeakDistribution(Carbon $start, Carbon $end): array;

    /**
     * Get machine bay utilization and cycle counts.
     */
    public function getMachineUtilization(Carbon $start, Carbon $end): array;

    /**
     * Get staff productivity leaderboard.
     */
    public function getStaffPerformance(Carbon $start, Carbon $end): array;

    /**
     * Get top retail add-ons and supplies sold.
     */
    public function getTopSuppliesSold(Carbon $start, Carbon $end, int $limit = 6): array;

    /**
     * Get lazy row stream for CSV export (constant memory via chunked eager loads).
     */
    public function getExportBookings(Carbon $start, Carbon $end): LazyCollection;
}
