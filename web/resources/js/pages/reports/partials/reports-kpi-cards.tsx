import {
    ArrowDownRight,
    ArrowUpRight,
    Banknote,
    CalendarCheck,
    Minus,
    Scale,
    Sparkles,
} from 'lucide-react';
import type {
    FinancialSummary,
    OperationalMetrics,
    ReportData,
} from '@/types/report';

interface ReportsKpiCardsProps {
    financial: FinancialSummary;
    operational: OperationalMetrics;
    growth: ReportData['growth'];
}

export default function ReportsKpiCards({
    financial,
    operational,
    growth,
}: ReportsKpiCardsProps) {
    const renderGrowthBadge = (val: number | null) => {
        if (val === null) return null;
        const isPos = val > 0;
        const isZero = val === 0;

        return (
            <div
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold sm:px-2 sm:text-[10px] ${
                    isPos
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : isZero
                          ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                }`}
            >
                {isPos ? (
                    <ArrowUpRight className="size-2.5 stroke-[2.5] sm:size-3" />
                ) : isZero ? (
                    <Minus className="size-2.5 stroke-[2.5] sm:size-3" />
                ) : (
                    <ArrowDownRight className="size-2.5 stroke-[2.5] sm:size-3" />
                )}
                <span>
                    {isPos ? '+' : ''}
                    {val}%
                </span>
            </div>
        );
    };

    return (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {/* Gross Revenue */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-xs sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10px] font-extrabold tracking-wider text-slate-400 uppercase sm:text-[11px] dark:text-slate-500">
                        Realized Revenue
                    </span>
                    <div className="flex size-7.5 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 sm:size-9 sm:rounded-2xl dark:text-emerald-400">
                        <Banknote className="size-3.5 sm:size-4.5" />
                    </div>
                </div>

                <div className="mt-2 sm:mt-3">
                    <div className="flex flex-wrap items-baseline gap-1 sm:gap-2">
                        <span className="truncate text-base font-black tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                            ₱
                            {financial.gross_revenue.toLocaleString('en-PH', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </span>
                        {renderGrowthBadge(growth.gross_revenue)}
                    </div>
                    <div className="mt-1 flex flex-col gap-0.5 text-[10px] text-slate-500 sm:mt-1.5 sm:flex-row sm:items-center sm:justify-between sm:text-[11px] dark:text-slate-400">
                        <span className="truncate">
                            ₱
                            {financial.unpaid_revenue.toLocaleString('en-PH', {
                                minimumFractionDigits: 2,
                            })}{' '}
                            unpaid
                        </span>
                        <span className="shrink-0 font-semibold text-emerald-600 dark:text-emerald-400">
                            Paid in full
                        </span>
                    </div>
                </div>
            </div>

            {/* Laundry Volume Processed */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-xs sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10px] font-extrabold tracking-wider text-slate-400 uppercase sm:text-[11px] dark:text-slate-500">
                        Total Volume
                    </span>
                    <div className="flex size-7.5 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5] sm:size-9 sm:rounded-2xl">
                        <Scale className="size-3.5 sm:size-4.5" />
                    </div>
                </div>

                <div className="mt-2 sm:mt-3">
                    <div className="flex flex-wrap items-baseline gap-1 sm:gap-2">
                        <span className="truncate text-base font-black tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                            {operational.total_weight_kg.toLocaleString()}{' '}
                            <span className="text-xs font-bold text-slate-500 sm:text-base">
                                kg
                            </span>
                        </span>
                        {renderGrowthBadge(growth.total_weight_kg)}
                    </div>
                    <div className="mt-1 flex flex-col gap-0.5 text-[10px] text-slate-500 sm:mt-1.5 sm:flex-row sm:items-center sm:justify-between sm:text-[11px] dark:text-slate-400">
                        <span className="truncate">
                            {operational.total_loads} machine cycles
                        </span>
                        <span className="shrink-0 font-semibold text-[#01B5E5]">
                            ~8 kg/load
                        </span>
                    </div>
                </div>
            </div>

            {/* Total Bookings & Completion */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-xs sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10px] font-extrabold tracking-wider text-slate-400 uppercase sm:text-[11px] dark:text-slate-500">
                        Total Orders
                    </span>
                    <div className="flex size-7.5 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 sm:size-9 sm:rounded-2xl dark:text-blue-400">
                        <CalendarCheck className="size-3.5 sm:size-4.5" />
                    </div>
                </div>

                <div className="mt-2 sm:mt-3">
                    <div className="flex flex-wrap items-baseline gap-1 sm:gap-2">
                        <span className="truncate text-base font-black tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                            {operational.total_bookings.toLocaleString()}
                        </span>
                        {renderGrowthBadge(growth.total_bookings)}
                    </div>
                    <div className="mt-1 flex flex-col gap-0.5 text-[10px] text-slate-500 sm:mt-1.5 sm:flex-row sm:items-center sm:justify-between sm:text-[11px] dark:text-slate-400">
                        <span className="truncate">
                            {operational.completed_count} completed
                        </span>
                        <span className="shrink-0 font-semibold text-emerald-600 dark:text-emerald-400">
                            {operational.completion_rate}% done
                        </span>
                    </div>
                </div>
            </div>

            {/* Average Order Value (AOV) */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-xs sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10px] font-extrabold tracking-wider text-slate-400 uppercase sm:text-[11px] dark:text-slate-500">
                        Average Order
                    </span>
                    <div className="flex size-7.5 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 sm:size-9 sm:rounded-2xl dark:text-amber-400">
                        <Sparkles className="size-3.5 sm:size-4.5" />
                    </div>
                </div>

                <div className="mt-2 sm:mt-3">
                    <div className="flex flex-wrap items-baseline gap-1 sm:gap-2">
                        <span className="truncate text-base font-black tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                            ₱
                            {financial.average_order_value.toLocaleString(
                                'en-PH',
                                {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                },
                            )}
                        </span>
                        {renderGrowthBadge(growth.average_order_value)}
                    </div>
                    <div className="mt-1 flex flex-col gap-0.5 text-[10px] text-slate-500 sm:mt-1.5 sm:flex-row sm:items-center sm:justify-between sm:text-[11px] dark:text-slate-400">
                        <span className="truncate">Turnaround</span>
                        <span className="shrink-0 font-semibold text-slate-700 dark:text-slate-300">
                            {operational.avg_turnaround_minutes !== null
                                ? `${operational.avg_turnaround_minutes}m`
                                : '< 1h'}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
