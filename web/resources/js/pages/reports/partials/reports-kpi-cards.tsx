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
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    isPos
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : isZero
                          ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                }`}
            >
                {isPos ? (
                    <ArrowUpRight className="size-3 stroke-[2.5]" />
                ) : isZero ? (
                    <Minus className="size-3 stroke-[2.5]" />
                ) : (
                    <ArrowDownRight className="size-3 stroke-[2.5]" />
                )}
                <span>
                    {isPos ? '+' : ''}
                    {val}%
                </span>
            </div>
        );
    };

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Gross Revenue */}
            <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                        Realized Revenue
                    </span>
                    <div className="flex size-9 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <Banknote className="size-4.5" />
                    </div>
                </div>

                <div className="mt-3">
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                            ₱
                            {financial.gross_revenue.toLocaleString('en-PH', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </span>
                        {renderGrowthBadge(growth.gross_revenue)}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                            ₱
                            {financial.unpaid_revenue.toLocaleString('en-PH', {
                                minimumFractionDigits: 2,
                            })}{' '}
                            unpaid
                        </span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            Paid in full
                        </span>
                    </div>
                </div>
            </div>

            {/* Laundry Volume Processed */}
            <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                        Total Laundry Volume
                    </span>
                    <div className="flex size-9 items-center justify-center rounded-2xl bg-sky-500/10 text-[#01B5E5]">
                        <Scale className="size-4.5" />
                    </div>
                </div>

                <div className="mt-3">
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                            {operational.total_weight_kg.toLocaleString()}{' '}
                            <span className="text-base font-bold text-slate-500">
                                kg
                            </span>
                        </span>
                        {renderGrowthBadge(growth.total_weight_kg)}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                            {operational.total_loads} machine cycles run
                        </span>
                        <span className="font-semibold text-[#01B5E5]">
                            ~8 kg/load
                        </span>
                    </div>
                </div>
            </div>

            {/* Total Bookings & Completion */}
            <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                        Total Orders Intake
                    </span>
                    <div className="flex size-9 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                        <CalendarCheck className="size-4.5" />
                    </div>
                </div>

                <div className="mt-3">
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                            {operational.total_bookings.toLocaleString()}
                        </span>
                        {renderGrowthBadge(growth.total_bookings)}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{operational.completed_count} completed</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {operational.completion_rate}% completion
                        </span>
                    </div>
                </div>
            </div>

            {/* Average Order Value (AOV) */}
            <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                        Average Order Value
                    </span>
                    <div className="flex size-9 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        <Sparkles className="size-4.5" />
                    </div>
                </div>

                <div className="mt-3">
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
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
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Avg. Turnaround</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {operational.avg_turnaround_minutes !== null
                                ? `${operational.avg_turnaround_minutes} mins`
                                : 'Under 1 hr'}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
