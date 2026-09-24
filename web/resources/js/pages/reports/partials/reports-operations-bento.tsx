import { Award, Boxes, Clock, Package, Waves } from 'lucide-react';
import { useMemo } from 'react';
import type {
    HourlyPeakItem,
    MachineUtilizationItem,
    StaffPerformanceItem,
    TopSupplyItem,
} from '@/types/report';

interface ReportsOperationsBentoProps {
    hourly_peak: HourlyPeakItem[];
    machine_utilization: MachineUtilizationItem[];
    staff_performance: StaffPerformanceItem[];
    top_supplies: TopSupplyItem[];
}

export default function ReportsOperationsBento({
    hourly_peak,
    machine_utilization,
    staff_performance,
    top_supplies,
}: ReportsOperationsBentoProps) {
    const maxHourlyVal = useMemo(() => {
        if (hourly_peak.length === 0) return 1;
        return Math.max(...hourly_peak.map((h) => h.count), 1);
    }, [hourly_peak]);

    const maxMachineCycles = useMemo(() => {
        if (machine_utilization.length === 0) return 1;
        return Math.max(...machine_utilization.map((m) => m.period_cycles), 1);
    }, [machine_utilization]);

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Peak Rush Hours & Fleet Utilization */}
            <div className="grid grid-cols-1 gap-3.5 sm:gap-6 lg:grid-cols-2">
                {/* Peak Hours Rush Curve */}
                <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5] sm:size-7 sm:rounded-xl">
                                    <Clock className="size-3.5 sm:size-4" />
                                </span>
                                <h3 className="text-xs font-black text-slate-900 sm:text-sm dark:text-white">
                                    Hourly Intake Distribution
                                </h3>
                            </div>
                            <p className="mt-0.5 text-[10.5px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                                24-hour store traffic curve identifying rush
                                windows
                            </p>
                        </div>
                    </div>

                    {/* 24-hour bar column chart */}
                    <div className="mt-4 flex h-36 scrollbar-none items-end gap-1 overflow-x-auto pt-3 sm:mt-6 sm:h-40 sm:gap-1.5 sm:pt-4">
                        {hourly_peak.map((hp) => {
                            const heightPercent = Math.max(
                                (hp.count / maxHourlyVal) * 100,
                                hp.count > 0 ? 12 : 3,
                            );
                            const isPeak =
                                hp.count === maxHourlyVal && hp.count > 0;

                            return (
                                <div
                                    key={hp.hour}
                                    title={`${hp.label}: ${hp.count} bookings (₱${hp.revenue.toFixed(2)})`}
                                    className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
                                >
                                    <div
                                        style={{
                                            height: `${heightPercent}%`,
                                        }}
                                        className={`w-full rounded-t transition-all ${
                                            isPeak
                                                ? 'bg-amber-500'
                                                : hp.count > 0
                                                  ? 'bg-[#01B5E5]/80 hover:bg-[#01B5E5]'
                                                  : 'bg-slate-100 dark:bg-slate-800'
                                        }`}
                                    />
                                    {hp.hour % 3 === 0 && (
                                        <span className="mt-1.5 truncate text-[8.5px] font-bold text-slate-400 sm:text-[9px]">
                                            {hp.label}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Machine Fleet Bay Utilization */}
                <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5] sm:size-7 sm:rounded-xl">
                                    <Waves className="size-3.5 sm:size-4" />
                                </span>
                                <h3 className="text-xs font-black text-slate-900 sm:text-sm dark:text-white">
                                    Machine Bay Utilization
                                </h3>
                            </div>
                            <p className="mt-0.5 text-[10.5px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                                Throughput and cycles completed per commercial
                                unit
                            </p>
                        </div>
                    </div>

                    <div className="mt-3.5 max-h-56 space-y-2 overflow-y-auto pr-1 sm:mt-4 sm:space-y-2.5">
                        {machine_utilization.length === 0 ? (
                            <p className="py-6 text-center text-xs text-slate-400">
                                No machines registered.
                            </p>
                        ) : (
                            machine_utilization.map((m) => {
                                const percent = Math.min(
                                    100,
                                    Math.round(
                                        (m.period_cycles / maxMachineCycles) *
                                            100,
                                    ),
                                );
                                return (
                                    <div
                                        key={m.id}
                                        className="rounded-xl border border-slate-100 bg-slate-50/50 p-2 transition-all sm:rounded-2xl sm:p-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                                    >
                                        <div className="flex items-center justify-between text-xs">
                                            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                                                <span className="shrink-0 rounded-lg bg-slate-200/70 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-700 sm:text-[10px] dark:bg-slate-700 dark:text-slate-300">
                                                    {m.code}
                                                </span>
                                                <span className="truncate font-bold text-slate-800 dark:text-slate-200">
                                                    {m.name}
                                                </span>
                                                {m.stack_bay ? (
                                                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                        Bay {m.stack_bay}
                                                    </span>
                                                ) : null}
                                                {m.type ? (
                                                    <span
                                                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                                            m.type === 'dryer'
                                                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                                                : 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                                                        }`}
                                                    >
                                                        {m.type === 'dryer'
                                                            ? 'Dryer'
                                                            : 'Washer'}
                                                    </span>
                                                ) : null}
                                            </div>
                                            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                                                <span
                                                    className={`text-[10.5px] font-extrabold sm:text-[11px] ${
                                                        m.type === 'dryer'
                                                            ? 'text-amber-500'
                                                            : 'text-[#01B5E5]'
                                                    }`}
                                                >
                                                    {m.period_cycles} cycles
                                                </span>
                                                <span className="text-[9px] text-slate-400 sm:text-[10px]">
                                                    ({m.period_kg} kg)
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/60 dark:bg-slate-700">
                                            <div
                                                style={{ width: `${percent}%` }}
                                                className={`h-full ${
                                                    m.type === 'dryer'
                                                        ? 'bg-amber-500'
                                                        : 'bg-[#01B5E5]'
                                                }`}
                                            />
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {/* Staff Leaderboard & Top Retail Supplies */}
            <div className="grid grid-cols-1 gap-3.5 sm:gap-6 lg:grid-cols-2">
                {/* Staff Productivity Leaderboard */}
                <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 sm:size-7 sm:rounded-xl dark:text-amber-400">
                                    <Award className="size-3.5 sm:size-4" />
                                </span>
                                <h3 className="text-xs font-black text-slate-900 sm:text-sm dark:text-white">
                                    Staff Productivity Leaderboard
                                </h3>
                            </div>
                            <p className="mt-0.5 text-[10.5px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                                Orders completed, weight processed, and
                                fulfillment speed
                            </p>
                        </div>
                    </div>

                    <div className="mt-3.5 space-y-2 sm:mt-4 sm:space-y-2.5">
                        {staff_performance.length === 0 ? (
                            <p className="py-6 text-center text-xs text-slate-400">
                                No staff records available for this period.
                            </p>
                        ) : (
                            staff_performance.map((staff, idx) => (
                                <div
                                    key={staff.id}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 sm:rounded-2xl sm:p-3 dark:border-slate-800 dark:bg-slate-800/40"
                                >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <span
                                            className={`flex size-6.5 shrink-0 items-center justify-center rounded-lg text-[10.5px] font-black sm:size-7 sm:rounded-xl sm:text-xs ${
                                                idx === 0
                                                    ? 'bg-amber-500 text-white'
                                                    : idx === 1
                                                      ? 'bg-slate-300 text-slate-800 dark:bg-slate-700 dark:text-white'
                                                      : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                            }`}
                                        >
                                            #{idx + 1}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                                                {staff.name}
                                            </div>
                                            <div className="truncate text-[10px] text-slate-400">
                                                {staff.email}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0 text-right text-xs">
                                        <div className="text-[11px] font-black text-slate-900 sm:text-xs dark:text-white">
                                            {staff.completed_count} orders (
                                            {staff.total_kg} kg)
                                        </div>
                                        <div className="text-[9.5px] text-slate-500 sm:text-[10px] dark:text-slate-400">
                                            {staff.avg_turnaround_minutes !==
                                            null
                                                ? `Speed: ~${staff.avg_turnaround_minutes}m`
                                                : 'Speed: On pace'}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Top Retail Supplies Sold */}
                <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5] sm:size-7 sm:rounded-xl">
                                    <Package className="size-3.5 sm:size-4" />
                                </span>
                                <h3 className="text-xs font-black text-slate-900 sm:text-sm dark:text-white">
                                    Top Retail Add-on Supplies
                                </h3>
                            </div>
                            <p className="mt-0.5 text-[10.5px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                                Best-selling detergents, softeners, and bleach
                            </p>
                        </div>
                    </div>

                    <div className="mt-3.5 space-y-2 sm:mt-4 sm:space-y-2.5">
                        {top_supplies.length === 0 ? (
                            <p className="py-6 text-center text-xs text-slate-400">
                                No add-on retail supplies recorded for this
                                period.
                            </p>
                        ) : (
                            top_supplies.map((sup, idx) => (
                                <div
                                    key={sup.name + idx}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 sm:rounded-2xl sm:p-3 dark:border-slate-800 dark:bg-slate-800/40"
                                >
                                    <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                                        <div className="flex size-7.5 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5] sm:size-8 sm:rounded-xl">
                                            <Boxes className="size-3.5 sm:size-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                                                {sup.name}
                                            </div>
                                            <div className="truncate text-[10px] text-slate-400 capitalize">
                                                {sup.category} • In stock:{' '}
                                                {sup.current_stock}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0 text-right text-xs">
                                        <div className="text-[11px] font-black text-slate-900 sm:text-xs dark:text-white">
                                            {sup.total_qty} sold
                                        </div>
                                        <div className="text-[10.5px] font-bold text-[#01B5E5] sm:text-[11px]">
                                            ₱
                                            {sup.total_sales.toLocaleString(
                                                'en-PH',
                                                {
                                                    minimumFractionDigits: 2,
                                                },
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
