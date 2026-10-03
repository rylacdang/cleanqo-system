<?php

namespace App\Services;

use App\Enums\BookingIntakeStatus;
use App\Enums\BookingStatus;
use App\Enums\MachineStatus;
use App\Models\Booking;
use App\Models\Machine;
use App\Models\Supply;
use App\Models\User;
use App\Repositories\Dashboard\DashboardRepositoryInterface;

class DashboardService
{
    public function __construct(
        private readonly DashboardRepositoryInterface $dashboardRepo
    ) {}

    /**
     * Compile real-time aggregated dashboard data.
     */
    public function getDashboardData(): array
    {
        $dailyGoalKg = 250.0;
        $todayIntakeKg = $this->dashboardRepo->getTodayIntakeKg();
        $todaySales = $this->dashboardRepo->getTodaySales();
        $machineCounts = $this->dashboardRepo->getMachineCounts();

        // Stats card calculations
        $totalMachines = max(1, $machineCounts['total_count']);
        $runningMachines = $machineCounts['running_count'];
        $activeMachines = $machineCounts['active_count'];
        $utilizationRate = (int) round(($runningMachines / $totalMachines) * 100);

        // Format Equipment bays
        $equipmentBays = $this->dashboardRepo->getEquipmentBays(6)->map(function (Machine $machine, int $index) {
            $isDryer = $machine->isDryer();

            $statusText = match ($machine->status) {
                MachineStatus::RUNNING => 'Running',
                MachineStatus::PAUSED => 'Paused',
                MachineStatus::COMPLETED => 'Completed',
                default => 'Idle',
            };

            $tag = match ($machine->status) {
                MachineStatus::RUNNING => strtoupper($machine->current_cycle_mode?->label() ?? ($isDryer ? 'TUMBLE DRY' : 'WASH CYCLE')),
                MachineStatus::COMPLETED => 'UNLOAD READY',
                MachineStatus::AVAILABLE => 'AVAILABLE',
                default => strtoupper($machine->status->label()),
            };

            $tagColor = match ($machine->status) {
                MachineStatus::RUNNING => $isDryer
                    ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                    : 'bg-[#01B5E5]/10 text-[#01B5E5] dark:bg-[#01B5E5]/20 dark:text-sky-300',
                MachineStatus::COMPLETED => 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
                MachineStatus::AVAILABLE => 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
                default => 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
            };

            $title = $machine->current_cycle_notes
                ?: ($machine->current_customer_name ? "Customer: {$machine->current_customer_name}" : ($machine->status === MachineStatus::AVAILABLE ? 'Ready for next intake' : $machine->name));

            $operatorName = $machine->current_customer_name ?: 'Branch Staff';
            $operatorInitials = $this->extractInitials($operatorName);

            $badgeColors = [
                'bg-[#01B5E5] text-white',
                'bg-sky-600 text-white',
                'bg-slate-700 text-white',
                'bg-emerald-600 text-white',
            ];

            return [
                'id' => $machine->code,
                'name' => $machine->name,
                'type' => $machine->type->value,
                'stack_bay' => (int) $machine->stack_bay,
                'stack_position' => $machine->stack_position,
                'capacity' => round((float) $machine->capacity_kg).' KG',
                'tag' => $tag,
                'tagColor' => $tagColor,
                'title' => $title,
                'operator' => $operatorName,
                'operatorInitials' => $operatorInitials,
                'operatorBadgeColor' => $badgeColors[$index % count($badgeColors)],
                'progress' => $machine->progress_percentage,
                'timeRemaining' => $machine->remaining_formatted ?: ($machine->status === MachineStatus::AVAILABLE ? 'Ready' : 'Idle'),
                'temp' => $isDryer ? '65°C High' : '40°C Warm',
                'status' => $statusText,
            ];
        })->values()->all();

        // Format Recent Batches
        $recentBatches = $this->dashboardRepo->getRecentBatches(5)->map(function (Booking $booking, int $index) {
            $operatorName = $booking->assignedStaff?->name ?? ($booking->is_self_service ? 'Customer DIY' : 'Unassigned');
            $operatorInitials = $this->extractInitials($operatorName);

            $badgeColors = [
                'bg-[#01B5E5] text-white',
                'bg-sky-600 text-white',
                'bg-slate-700 text-white',
                'bg-purple-600 text-white',
            ];

            $dateLabel = $booking->created_at?->isToday()
                ? 'Today, '.$booking->created_at->format('g:i A')
                : ($booking->created_at?->format('M d, g:i A') ?? 'Recent');

            $statusText = match ($booking->status) {
                BookingStatus::IN_PROGRESS => 'In Wash',
                BookingStatus::READY_FOR_PICKUP => 'Ready for Pickup',
                BookingStatus::COMPLETED => 'Ready for Pickup',
                default => $booking->status->label(),
            };

            return [
                'id' => (string) $booking->id,
                'ticketNo' => $booking->booking_code,
                'customer' => $booking->customer_name,
                'operator' => $operatorName,
                'operatorInitials' => $operatorInitials,
                'operatorBadgeColor' => $badgeColors[$index % count($badgeColors)],
                'date' => $dateLabel,
                'serviceTag' => strtoupper($booking->service_type?->label() ?? 'WASH & DRY'),
                'serviceColor' => $booking->service_type?->badgeClass() ?? 'bg-[#01B5E5]/10 text-[#01B5E5]',
                'weightOrPieces' => $booking->weight_kg === null ? 'Pending after weighing' : "{$booking->weight_kg} KG ({$booking->loads_count} Load".($booking->loads_count !== 1 ? 's' : '').')',
                'status' => $booking->intake_status === BookingIntakeStatus::AWAITING_INTAKE && $booking->status === BookingStatus::PENDING ? 'Awaiting weighing' : $statusText,
            ];
        })->values()->all();

        // Format Weekly Intake
        $weeklyIntake = $this->dashboardRepo->getWeeklyIntake(5, $dailyGoalKg);

        // Format Branch Staff
        $branchStaff = $this->dashboardRepo->getBranchStaff(4)->map(function (User $user, int $index) {
            $badgeColors = [
                'bg-[#01B5E5] text-white',
                'bg-sky-600 text-white',
                'bg-slate-700 text-white',
                'bg-emerald-600 text-white',
            ];

            return [
                'name' => $user->name,
                'role' => 'Laundry Specialist',
                'initials' => $this->extractInitials($user->name),
                'badgeColor' => $badgeColors[$index % count($badgeColors)],
            ];
        })->values()->all();

        // Format Supplies
        $supplies = $this->dashboardRepo->getSupplyItems(3)->map(function (Supply $supply) {
            $isLowStock = $supply->stock > 0 && $supply->stock <= $supply->min_stock_alert;
            $isOutOfStock = $supply->stock <= 0;

            $status = $isOutOfStock ? 'Low Stock' : ($isLowStock ? 'Low Stock' : 'Good');
            $color = $isOutOfStock ? 'bg-rose-500' : ($isLowStock ? 'bg-amber-500' : 'bg-[#01B5E5]');

            $denominator = max(1, $supply->min_stock_alert * 3);
            $level = (int) min(100, max(5, round(($supply->stock / $denominator) * 100)));

            return [
                'id' => (string) $supply->id,
                'name' => $supply->name,
                'category' => $supply->category?->label() ?? 'Laundry Supply',
                'level' => $level,
                'amount' => "{$supply->stock} {$supply->unit}",
                'status' => $status,
                'color' => $color,
            ];
        })->values()->all();

        return [
            'stats' => [
                'today_intake_kg' => $todayIntakeKg,
                'daily_goal_kg' => $dailyGoalKg,
                'intake_label' => number_format($todayIntakeKg, 1)." KG / {$dailyGoalKg} KG Goal",
                'running_machines' => $runningMachines,
                'active_machines' => $activeMachines,
                'total_machines' => $machineCounts['total_count'],
                'machines_label' => "{$activeMachines} / {$machineCounts['total_count']} Active Units",
                'gross_revenue' => $todaySales['gross_revenue'],
                'gross_revenue_formatted' => '₱'.number_format($todaySales['gross_revenue'], 2).' Sales',
                'orders_count' => $todaySales['orders_count'],
                'orders_label' => "{$todaySales['orders_count']} Invoiced Batches",
            ],
            'branch_statistics' => [
                'capacity_percentage' => $utilizationRate,
                'active_units' => $activeMachines,
                'total_units' => $machineCounts['total_count'],
                'summary_text' => "Holy Spirit branch is running at {$utilizationRate}% capacity ({$activeMachines}/{$machineCounts['total_count']} units active).",
                'weekly_intake' => $weeklyIntake,
            ],
            'equipment_bays' => $equipmentBays,
            'recent_batches' => $recentBatches,
            'on_duty_operators' => $branchStaff,
            'supply_items' => $supplies,
        ];
    }

    private function extractInitials(string $name): string
    {
        $words = explode(' ', trim($name));
        $initials = '';
        foreach (array_slice($words, 0, 2) as $w) {
            $initials .= mb_strtoupper(mb_substr($w, 0, 1));
        }

        return $initials ?: 'CQ';
    }
}
