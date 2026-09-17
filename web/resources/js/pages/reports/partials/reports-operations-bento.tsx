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
        <div className="space-y-6">
            {/* Peak Rush Hours & Fleet Utilization */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Peak Hours Rush Curve */}
                <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                    <Clock className="size-3.5" />
                                </span>
                                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                    Hourly Intake Distribution
                                </h3>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                24-hour store traffic curve identifying rush
                                windows
                            </p>
                        </div>
                    </div>

                    {/* 24-hour bar column chart */}
                    <div className="mt-6 flex h-40 items-end gap-1 pt-4 sm:gap-1.5">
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
                                        <span className="mt-1.5 truncate text-[9px] font-bold text-slate-400">
                                            {hp.label}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Machine Fleet Bay Utilization */}
                <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                    <Waves className="size-3.5" />
                                </span>
                                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                    Machine Bay Utilization
                                </h3>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Throughput and cycles completed per commercial
                                unit
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 max-h-56 space-y-2.5 overflow-y-auto pr-1">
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
                                        className="rounded-2xl border border-slate-100 bg-slate-50/50 p-2.5 transition-all dark:border-slate-800 dark:bg-slate-800/40"
                                    >
                                        <div className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="rounded-lg bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                                                    {m.code}
                                                </span>
                                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                                    {m.name}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[11px] font-extrabold text-[#01B5E5]">
                                                    {m.period_cycles} cycles
                                                </span>
                                                <span className="text-[10px] text-slate-400">
                                                    ({m.period_kg} kg)
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/60 dark:bg-slate-700">
                                            <div
                                                style={{ width: `${percent}%` }}
                                                className="h-full bg-[#01B5E5]"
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
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Staff Productivity Leaderboard */}
                <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                    <Award className="size-3.5" />
                                </span>
                                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                    Staff Productivity Leaderboard
                                </h3>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Orders completed, weight processed, and
                                fulfillment speed
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 space-y-2.5">
                        {staff_performance.length === 0 ? (
                            <p className="py-6 text-center text-xs text-slate-400">
                                No staff records available for this period.
                            </p>
                        ) : (
                            staff_performance.map((staff, idx) => (
                                <div
                                    key={staff.id}
                                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                                >
                                    <div className="flex items-center gap-3">
                                        <span
                                            className={`flex size-7 items-center justify-center rounded-xl text-xs font-black ${
                                                idx === 0
                                                    ? 'bg-amber-500 text-white'
                                                    : idx === 1
                                                      ? 'bg-slate-300 text-slate-800 dark:bg-slate-700 dark:text-white'
                                                      : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                            }`}
                                        >
                                            #{idx + 1}
                                        </span>
                                        <div>
                                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                {staff.name}
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                                {staff.email}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="text-right text-xs">
                                        <div className="font-black text-slate-900 dark:text-white">
                                            {staff.completed_count} orders (
                                            {staff.total_kg} kg)
                                        </div>
                                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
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
                <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                    <Package className="size-3.5" />
                                </span>
                                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                    Top Retail Add-on Supplies
                                </h3>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Best-selling detergents, softeners, and bleach
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 space-y-2.5">
                        {top_supplies.length === 0 ? (
                            <p className="py-6 text-center text-xs text-slate-400">
                                No add-on retail supplies recorded for this
                                period.
                            </p>
                        ) : (
                            top_supplies.map((sup, idx) => (
                                <div
                                    key={sup.name + idx}
                                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex size-8 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5]">
                                            <Boxes className="size-4" />
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                {sup.name}
                                            </div>
                                            <div className="text-[10px] text-slate-400 capitalize">
                                                {sup.category} • In stock:{' '}
                                                {sup.current_stock}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="text-right text-xs">
                                        <div className="font-black text-slate-900 dark:text-white">
                                            {sup.total_qty} sold
                                        </div>
                                        <div className="text-[11px] font-bold text-[#01B5E5]">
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
