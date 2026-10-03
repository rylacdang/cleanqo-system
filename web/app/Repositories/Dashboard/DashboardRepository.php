<?php

namespace App\Repositories\Dashboard;

use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Enums\Role;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\Supply;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;

class DashboardRepository implements DashboardRepositoryInterface
{
    public function getTodayIntakeKg(): float
    {
        $start = Carbon::today();
        $end = $start->copy()->addDay();

        return (float) Booking::where('created_at', '>=', $start)
            ->where('created_at', '<', $end)
            ->where('status', '!=', BookingStatus::CANCELLED->value)
            ->sum('weight_kg');
    }

    public function getTodaySales(): array
    {
        $start = Carbon::today();
        $end = $start->copy()->addDay();

        $result = Booking::where('created_at', '>=', $start)
            ->where('created_at', '<', $end)
            ->where('status', '!=', BookingStatus::CANCELLED->value)
            ->selectRaw(<<<'SQL'
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS gross_revenue,
                COUNT(*) AS total_orders
            SQL)
            ->first();

        return [
            'gross_revenue' => (float) ($result->gross_revenue ?? 0.0),
            'orders_count' => (int) ($result->total_orders ?? 0),
        ];
    }

    public function getMachineCounts(): array
    {
        $total = Machine::count();
        $running = Machine::where('status', MachineStatus::RUNNING->value)->count();
        $active = Machine::whereIn('status', [
            MachineStatus::RUNNING->value,
            MachineStatus::PAUSED->value,
            MachineStatus::RESERVED->value,
            MachineStatus::COMPLETED->value,
        ])->count();

        return [
            'running_count' => $running,
            'active_count' => $active,
            'total_count' => $total,
        ];
    }

    public function getEquipmentBays(int $limit = 6): Collection
    {
        return Machine::query()
            ->orderByRaw("
                CASE 
                    WHEN status IN ('running', 'paused') THEN 1
                    WHEN status = 'completed' THEN 2 
                    WHEN status = 'reserved' THEN 3 
                    WHEN status = 'available' THEN 4 
                    ELSE 5 
                END
            ")
            ->orderBy('code')
            ->limit($limit)
            ->get();
    }

    public function getRecentBatches(int $limit = 5): Collection
    {
        return Booking::query()
            ->with(['assignedStaff', 'assignedMachine'])
            ->latest('id')
            ->limit($limit)
            ->get();
    }

    public function getWeeklyIntake(int $days = 5, float $dailyGoalKg = 250.0): array
    {
        $items = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $isToday = ($i === 0);
            $start = $date->copy()->startOfDay();
            $end = $date->copy()->endOfDay();

            $kg = (float) Booking::where('created_at', '>=', $start)
                ->where('created_at', '<=', $end)
                ->where('status', '!=', BookingStatus::CANCELLED->value)
                ->sum('weight_kg');

            $dayLabel = $isToday ? 'Today' : $date->format('D');
            $percentage = $dailyGoalKg > 0 ? ($kg / $dailyGoalKg) * 100 : 0;
            $heightPct = (int) min(100, max(8, round($percentage)));

            $items[] = [
                'day' => $dayLabel,
                'kg' => number_format($kg, 1).' KG',
                'height' => "{$heightPct}%",
                'isToday' => $isToday,
            ];
        }

        return $items;
    }

    public function getBranchStaff(int $limit = 4): Collection
    {
        return User::query()
            ->where('role', Role::STAFF)
            ->orderBy('name')
            ->limit($limit)
            ->get();
    }

    public function getSupplyItems(int $limit = 3): Collection
    {
        return Supply::query()
            ->orderByRaw('CASE WHEN stock = 0 THEN 1 WHEN stock <= min_stock_alert THEN 2 ELSE 3 END')
            ->orderBy('stock', 'asc')
            ->limit($limit)
            ->get();
    }
}
