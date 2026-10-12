<?php

namespace App\Repositories\Report;

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
use App\Enums\BookingStatus;
use App\Enums\Role;
use App\Models\Booking;
use App\Models\BookingItem;
use App\Models\Machine;
use App\Models\User;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\LazyCollection;

class ReportRepository implements ReportRepositoryInterface
{
    public function getFinancialSummary(Carbon $start, Carbon $end): array
    {
        $summary = Booking::query()
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw(<<<'SQL'
                COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS gross_revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'unpaid' AND status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS unpaid_revenue,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS total_revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status != 'cancelled' THEN 1 ELSE 0 END), 0) AS paid_orders_count,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' AND payment_method = 'cash' AND status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS cash_revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' AND payment_method = 'cash' AND status != 'cancelled' THEN 1 ELSE 0 END), 0) AS cash_count,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' AND payment_method = 'gcash' AND status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS gcash_revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' AND payment_method = 'gcash' AND status != 'cancelled' THEN 1 ELSE 0 END), 0) AS gcash_count
            SQL)
            ->first();

        $grossRevenue = (float) ($summary->gross_revenue ?? 0);
        $unpaidRevenue = (float) ($summary->unpaid_revenue ?? 0);
        $totalRevenue = (float) ($summary->total_revenue ?? 0);
        $paidCount = (int) ($summary->paid_orders_count ?? 0);
        $aov = $paidCount > 0 ? round($grossRevenue / $paidCount, 2) : 0.0;

        $cashRevenue = (float) ($summary->cash_revenue ?? 0);
        $cashCount = (int) ($summary->cash_count ?? 0);
        $gcashRevenue = (float) ($summary->gcash_revenue ?? 0);
        $gcashCount = (int) ($summary->gcash_count ?? 0);

        $paymentMethods = [
            [
                'method' => 'cash',
                'label' => 'Cash Over Counter',
                'count' => $cashCount,
                'total' => $cashRevenue,
                'percentage' => $grossRevenue > 0 ? round(($cashRevenue / $grossRevenue) * 100, 1) : 0.0,
            ],
            [
                'method' => 'gcash',
                'label' => 'GCash Digital QR',
                'count' => $gcashCount,
                'total' => $gcashRevenue,
                'percentage' => $grossRevenue > 0 ? round(($gcashRevenue / $grossRevenue) * 100, 1) : 0.0,
            ],
        ];

        return [
            'gross_revenue' => $grossRevenue,
            'unpaid_revenue' => $unpaidRevenue,
            'total_revenue' => $totalRevenue,
            'average_order_value' => $aov,
            'payment_methods' => $paymentMethods,
        ];
    }

    public function getRevenueTrend(Carbon $start, Carbon $end, string $interval = 'day'): array
    {
        $isSqlite = DB::connection()->getDriverName() === 'sqlite';
        $dateExpr = $isSqlite
            ? "strftime('%Y-%m-%d', created_at)"
            : "DATE_FORMAT(created_at, '%Y-%m-%d')";

        $rows = Booking::query()
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw("
                {$dateExpr} AS date_key,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS revenue,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN 1 ELSE 0 END), 0) AS orders,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN weight_kg ELSE 0 END), 0) AS weight_kg
            ")
            ->groupBy('date_key')
            ->get()
            ->keyBy('date_key');

        $timeline = [];
        $period = CarbonPeriod::create($start->copy()->startOfDay(), '1 day', $end->copy()->startOfDay());

        foreach ($period as $date) {
            $key = $date->format('Y-m-d');
            $row = $rows->get($key);

            $timeline[] = [
                'date' => $key,
                'label' => $date->format('M d'),
                'day_name' => $date->format('D'),
                'revenue' => (float) ($row->revenue ?? 0),
                'orders' => (int) ($row->orders ?? 0),
                'weight_kg' => round((float) ($row->weight_kg ?? 0), 1),
            ];
        }

        return $timeline;
    }

    public function getOperationalMetrics(Carbon $start, Carbon $end): array
    {
        $isSqlite = DB::connection()->getDriverName() === 'sqlite';
        $turnaroundExpr = $isSqlite
            ? "AVG(CASE WHEN status = 'completed' AND completed_at IS NOT NULL THEN (strftime('%s', completed_at) - strftime('%s', created_at)) / 60.0 END)"
            : 'AVG(CASE WHEN status = \'completed\' AND completed_at IS NOT NULL THEN TIMESTAMPDIFF(MINUTE, created_at, completed_at) END)';

        $metrics = Booking::query()
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw(
                <<<SQL
                COUNT(*) AS total_bookings,
                COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed_count,
                COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_count,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN weight_kg ELSE 0 END), 0) AS total_weight_kg,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN loads_count ELSE 0 END), 0) AS total_loads,
                {$turnaroundExpr} AS avg_turnaround_minutes
                SQL
            )
            ->first();

        $totalBookings = (int) ($metrics->total_bookings ?? 0);
        $completedCount = (int) ($metrics->completed_count ?? 0);
        $cancelledCount = (int) ($metrics->cancelled_count ?? 0);
        $totalWeight = round((float) ($metrics->total_weight_kg ?? 0), 1);
        $totalLoads = (int) ($metrics->total_loads ?? 0);
        $completionRate = $totalBookings > 0 ? round(($completedCount / $totalBookings) * 100, 1) : 0.0;
        $avgTurnaround = $metrics->avg_turnaround_minutes !== null
            ? (int) round((float) $metrics->avg_turnaround_minutes)
            : null;

        return [
            'total_bookings' => $totalBookings,
            'completed_count' => $completedCount,
            'cancelled_count' => $cancelledCount,
            'completion_rate' => $completionRate,
            'total_weight_kg' => $totalWeight,
            'total_loads' => $totalLoads,
            'avg_turnaround_minutes' => $avgTurnaround,
        ];
    }

    public function getServiceModeBreakdown(Carbon $start, Carbon $end): array
    {
        $rows = Booking::query()
            ->whereBetween('created_at', [$start, $end])
            ->where('status', '!=', BookingStatus::CANCELLED->value)
            ->selectRaw('
                service_mode,
                COUNT(*) as count,
                COALESCE(SUM(total_amount), 0) as revenue,
                COALESCE(SUM(weight_kg), 0) as weight_kg
            ')
            ->groupBy('service_mode')
            ->get()
            ->keyBy('service_mode');

        $dropOff = $rows->get(BookingServiceMode::DROP_OFF->value);
        $selfService = $rows->get(BookingServiceMode::SELF_SERVICE->value);

        $dropOffCount = (int) ($dropOff->count ?? 0);
        $dropOffRev = (float) ($dropOff->revenue ?? 0);
        $dropOffKg = round((float) ($dropOff->weight_kg ?? 0), 1);

        $selfCount = (int) ($selfService->count ?? 0);
        $selfRev = (float) ($selfService->revenue ?? 0);
        $selfKg = round((float) ($selfService->weight_kg ?? 0), 1);

        $totalCount = $dropOffCount + $selfCount;

        return [
            'drop_off' => [
                'label' => 'Drop-off (Full Service)',
                'count' => $dropOffCount,
                'revenue' => $dropOffRev,
                'weight_kg' => $dropOffKg,
                'percentage' => $totalCount > 0 ? round(($dropOffCount / $totalCount) * 100, 1) : 0.0,
            ],
            'self_service' => [
                'label' => 'Self-Service (DIY)',
                'count' => $selfCount,
                'revenue' => $selfRev,
                'weight_kg' => $selfKg,
                'percentage' => $totalCount > 0 ? round(($selfCount / $totalCount) * 100, 1) : 0.0,
            ],
        ];
    }

    public function getServiceTierBreakdown(Carbon $start, Carbon $end): array
    {
        $rows = Booking::query()
            ->whereBetween('created_at', [$start, $end])
            ->where('status', '!=', BookingStatus::CANCELLED->value)
            ->selectRaw('
                service_type,
                COUNT(*) as count,
                COALESCE(SUM(total_amount), 0) as revenue
            ')
            ->groupBy('service_type')
            ->get()
            ->keyBy('service_type');

        $totalOrders = $rows->sum('count');

        $tiers = [];
        foreach (BookingServiceType::cases() as $type) {
            $row = $rows->get($type->value);
            $count = (int) ($row->count ?? 0);
            $rev = (float) ($row->revenue ?? 0);

            $tiers[] = [
                'service_type' => $type->value,
                'label' => $type->label(),
                'count' => $count,
                'revenue' => $rev,
                'percentage' => $totalOrders > 0 ? round(($count / $totalOrders) * 100, 1) : 0.0,
            ];
        }

        return $tiers;
    }

    public function getHourlyPeakDistribution(Carbon $start, Carbon $end): array
    {
        $isSqlite = DB::connection()->getDriverName() === 'sqlite';
        $hourExpr = $isSqlite
            ? "CAST(strftime('%H', created_at) AS INTEGER)"
            : 'HOUR(created_at)';

        $rows = Booking::query()
            ->whereBetween('created_at', [$start, $end])
            ->where('status', '!=', BookingStatus::CANCELLED->value)
            ->selectRaw("
                {$hourExpr} as hour_val,
                COUNT(*) as count,
                COALESCE(SUM(total_amount), 0) as revenue
            ")
            ->groupBy('hour_val')
            ->get()
            ->keyBy('hour_val');

        $distribution = [];
        for ($h = 0; $h < 24; $h++) {
            $row = $rows->get($h);
            $timeObj = Carbon::today()->setHour($h)->setMinute(0);

            $distribution[] = [
                'hour' => $h,
                'label' => $timeObj->format('ga'),
                'count' => (int) ($row->count ?? 0),
                'revenue' => (float) ($row->revenue ?? 0),
            ];
        }

        return $distribution;
    }

    public function getMachineUtilization(Carbon $start, Carbon $end): array
    {
        $allUsageRows = Booking::query()
            ->whereBetween('created_at', [$start, $end])
            ->where('status', '!=', BookingStatus::CANCELLED->value)
            ->get();

        $usageMap = [];
        foreach ($allUsageRows as $b) {
            $mids = array_unique(array_filter([
                $b->assigned_washer_id,
                $b->assigned_dryer_id,
                $b->assigned_machine_id,
            ]));

            foreach ($mids as $mid) {
                if (! isset($usageMap[$mid])) {
                    $usageMap[$mid] = ['booking_count' => 0, 'total_cycles' => 0, 'total_kg' => 0.0];
                }
                $usageMap[$mid]['booking_count']++;
                $usageMap[$mid]['total_cycles'] += (int) $b->loads_count;
                $usageMap[$mid]['total_kg'] += (float) $b->weight_kg;
            }
        }

        return Machine::query()
            ->select(['id', 'name', 'code', 'type', 'stack_bay', 'stack_position', 'status', 'capacity_kg', 'total_cycles_count'])
            ->orderBy('stack_bay')
            ->orderByRaw("CASE WHEN stack_position = 'top' THEN 1 ELSE 2 END")
            ->orderBy('code')
            ->get()
            ->map(function (Machine $machine) use ($usageMap) {
                $usage = $usageMap[$machine->id] ?? null;

                return [
                    'id' => $machine->id,
                    'name' => $machine->name,
                    'code' => $machine->code,
                    'type' => $machine->type->value,
                    'stack_bay' => (int) $machine->stack_bay,
                    'stack_position' => $machine->stack_position,
                    'status' => $machine->status,
                    'capacity_kg' => (float) $machine->capacity_kg,
                    'period_cycles' => (int) ($usage['total_cycles'] ?? 0),
                    'period_kg' => round((float) ($usage['total_kg'] ?? 0), 1),
                    'lifetime_cycles' => (int) $machine->total_cycles_count,
                ];
            })
            ->sortByDesc('period_cycles')
            ->values()
            ->all();
    }

    public function getStaffPerformance(Carbon $start, Carbon $end): array
    {
        $isSqlite = DB::connection()->getDriverName() === 'sqlite';
        $turnaroundExpr = $isSqlite
            ? "AVG(CASE WHEN status = 'completed' AND completed_at IS NOT NULL THEN (strftime('%s', completed_at) - strftime('%s', created_at)) / 60.0 END)"
            : 'AVG(CASE WHEN status = \'completed\' AND completed_at IS NOT NULL THEN TIMESTAMPDIFF(MINUTE, created_at, completed_at) END)';

        $staffRows = Booking::query()
            ->whereBetween('created_at', [$start, $end])
            ->whereNotNull('assigned_staff_id')
            ->selectRaw("
                assigned_staff_id,
                COUNT(*) as assigned_count,
                COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) as completed_count,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN weight_kg ELSE 0 END), 0) as total_kg,
                {$turnaroundExpr} as avg_turnaround_minutes
            ")
            ->groupBy('assigned_staff_id')
            ->get()
            ->keyBy('assigned_staff_id');

        $staffUsers = User::where('role', Role::STAFF)->select(['id', 'name', 'email'])->get();

        return $staffUsers->map(function (User $staff) use ($staffRows) {
            $perf = $staffRows->get($staff->id);

            return [
                'id' => $staff->id,
                'name' => $staff->name,
                'email' => $staff->email,
                'assigned_count' => (int) ($perf->assigned_count ?? 0),
                'completed_count' => (int) ($perf->completed_count ?? 0),
                'total_kg' => round((float) ($perf->total_kg ?? 0), 1),
                'avg_turnaround_minutes' => $perf?->avg_turnaround_minutes !== null
                    ? (int) round((float) $perf->avg_turnaround_minutes)
                    : null,
            ];
        })
            ->sortByDesc('completed_count')
            ->values()
            ->all();
    }

    public function getTopSuppliesSold(Carbon $start, Carbon $end, int $limit = 6): array
    {
        return BookingItem::query()
            ->join('bookings', 'booking_items.booking_id', '=', 'bookings.id')
            ->leftJoin('supplies', 'booking_items.supply_id', '=', 'supplies.id')
            ->whereBetween('bookings.created_at', [$start, $end])
            ->where('bookings.status', '!=', BookingStatus::CANCELLED->value)
            ->selectRaw("
                booking_items.supply_name,
                booking_items.supply_id,
                COALESCE(supplies.category, 'addon') as category,
                COALESCE(supplies.stock, 0) as current_stock,
                COALESCE(SUM(booking_items.quantity), 0) as total_qty,
                COALESCE(SUM(booking_items.subtotal), 0) as total_sales
            ")
            ->groupBy('booking_items.supply_name', 'booking_items.supply_id', 'supplies.category', 'supplies.stock')
            ->orderByDesc('total_qty')
            ->limit($limit)
            ->get()
            ->map(function ($row) {
                return [
                    'id' => $row->supply_id,
                    'name' => $row->supply_name,
                    'category' => $row->category,
                    'current_stock' => (int) $row->current_stock,
                    'total_qty' => (int) $row->total_qty,
                    'total_sales' => (float) $row->total_sales,
                ];
            })
            ->all();
    }

    public function getExportBookings(Carbon $start, Carbon $end): LazyCollection
    {
        return Booking::query()
            ->with([
                'customer:id,name,email',
                'assignedStaff:id,name,email',
                'assignedMachine:id,name,code',
                'assignedWasher:id,name,code',
                'assignedDryer:id,name,code',
                'items',
            ])
            ->whereBetween('created_at', [$start, $end])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->lazy(500);
    }
}
