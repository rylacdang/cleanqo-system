<?php

namespace App\Repositories\Dashboard;

use Illuminate\Database\Eloquent\Collection;

interface DashboardRepositoryInterface
{
    /**
     * Get today's total load intake in kilograms.
     */
    public function getTodayIntakeKg(): float;

    /**
     * Get today's gross sales revenue and order counts.
     */
    public function getTodaySales(): array;

    /**
     * Get active machine counts (running, active, and total).
     */
    public function getMachineCounts(): array;

    /**
     * Get equipment bays with their live status and cycle progress.
     */
    public function getEquipmentBays(int $limit = 6): Collection;

    /**
     * Get recent laundry queue bookings.
     */
    public function getRecentBatches(int $limit = 5): Collection;

    /**
     * Get daily intake load for the past N days.
     */
    public function getWeeklyIntake(int $days = 5, float $dailyGoalKg = 250.0): array;

    /**
     * Get active branch staff members.
     */
    public function getBranchStaff(int $limit = 4): Collection;

    /**
     * Get priority supply and detergent stock items.
     */
    public function getSupplyItems(int $limit = 3): Collection;
}
