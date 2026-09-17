import { Head, router } from '@inertiajs/react';
import {
    ArrowDownRight,
    ArrowUpRight,
    Award,
    Banknote,
    BarChart3,
    Boxes,
    Calendar,
    CalendarCheck,
    Clock,
    Download,
    Layers,
    Minus,
    Package,
    Scale,
    Sparkles,
    TrendingUp,
    Waves,
    Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    exportMethod as reportsExport,
    index as reportsIndex,
} from '@/routes/reports';
import CustomDateModal from './partials/custom-date-modal';

export interface ReportFilters {
    start_date: string;
    end_date: string;
    start_formatted: string;
    end_formatted: string;
    comparison_label: string;
}

export interface PaymentMethodItem {
    method: string;
    label: string;
    count: number;
    total: number;
    percentage: number;
}

export interface FinancialSummary {
    gross_revenue: number;
    unpaid_revenue: number;
    total_revenue: number;
    average_order_value: number;
    growth: number | null;
    payment_methods: PaymentMethodItem[];
}

export interface OperationalMetrics {
    total_bookings: number;
    completed_count: number;
    cancelled_count: number;
    completion_rate: number;
    total_weight_kg: number;
    total_loads: number;
    avg_turnaround_minutes: number | null;
    booking_growth: number | null;
    weight_growth: number | null;
}

export interface TimelinePoint {
    date: string;
    label: string;
    day_name: string;
    revenue: number;
    orders: number;
    weight_kg: number;
}

export interface ServiceModeItem {
    label: string;
    count: number;
    revenue: number;
    weight_kg: number;
    percentage: number;
}

export interface ServiceTierItem {
    service_type: string;
    label: string;
    count: number;
    revenue: number;
    percentage: number;
}

export interface HourlyPeakItem {
    hour: number;
    label: string;
    count: number;
    revenue: number;
}

export interface MachineUtilizationItem {
    id: number;
    name: string;
    code: string;
    status: string;
    capacity_kg: number;
    period_cycles: number;
    period_kg: number;
    lifetime_cycles: number;
}

export interface StaffPerformanceItem {
    id: number;
    name: string;
    email: string;
    assigned_count: number;
    completed_count: number;
    total_kg: number;
    avg_turnaround_minutes: number | null;
}

export interface TopSupplyItem {
    id: number | null;
    name: string;
    category: string;
    current_stock: number;
    total_qty: number;
    total_sales: number;
}

export interface ReportData {
    period: 'today' | '7d' | '30d' | 'month' | 'custom';
    filters: ReportFilters;
    financial: FinancialSummary;
    operational: OperationalMetrics;
    growth: {
        gross_revenue: number | null;
        total_bookings: number | null;
        total_weight_kg: number | null;
        average_order_value: number | null;
    };
    timeline: TimelinePoint[];
    service_modes: {
        drop_off: ServiceModeItem;
        self_service: ServiceModeItem;
    };
    service_tiers: ServiceTierItem[];
    hourly_peak: HourlyPeakItem[];
    machine_utilization: MachineUtilizationItem[];
    staff_performance: StaffPerformanceItem[];
    top_supplies: TopSupplyItem[];
}

interface ReportsPageProps {
    report: ReportData;
}

export default function ReportsIndex({ report }: ReportsPageProps) {
    const {
        period,
        filters,
        financial,
        operational,
        growth,
        timeline,
        service_modes,
        service_tiers,
        hourly_peak,
        machine_utilization,
        staff_performance,
        top_supplies,
    } = report;

    // Timeline metric tab
    const [timelineMetric, setTimelineMetric] = useState<
        'revenue' | 'weight' | 'orders'
    >('revenue');
    const [hoveredTimelineIndex, setHoveredTimelineIndex] = useState<
        number | null
    >(null);

    // Custom date modal state
    const [isCustomDateOpen, setIsCustomDateOpen] = useState(false);

    // Switch period tab
    const handlePeriodChange = (newPeriod: string) => {
        if (newPeriod === 'custom') {
            setIsCustomDateOpen(true);
            return;
        }

        router.get(
            reportsIndex.url({
                query: { period: newPeriod },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    // Apply custom date range
    const handleApplyCustomDate = (startDate: string, endDate: string) => {
        router.get(
            reportsIndex.url({
                query: {
                    period: 'custom',
                    start_date: startDate,
                    end_date: endDate,
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    // Trigger direct CSV export download
    const handleExportCsv = () => {
        const url = reportsExport.url({
            query: {
                period,
                start_date:
                    period === 'custom' ? filters.start_date : undefined,
                end_date: period === 'custom' ? filters.end_date : undefined,
            },
        });
        window.location.href = url;
    };

    // Max values for chart scaling
    const maxTimelineVal = useMemo(() => {
        if (timeline.length === 0) return 1;
        if (timelineMetric === 'revenue') {
            return Math.max(...timeline.map((t) => t.revenue), 100);
        }
        if (timelineMetric === 'weight') {
            return Math.max(...timeline.map((t) => t.weight_kg), 10);
        }
        return Math.max(...timeline.map((t) => t.orders), 5);
    }, [timeline, timelineMetric]);

    const maxHourlyVal = useMemo(() => {
        if (hourly_peak.length === 0) return 1;
        return Math.max(...hourly_peak.map((h) => h.count), 1);
    }, [hourly_peak]);

    const maxMachineCycles = useMemo(() => {
        if (machine_utilization.length === 0) return 1;
        return Math.max(...machine_utilization.map((m) => m.period_cycles), 1);
    }, [machine_utilization]);

    // Peak stats for timeline
    const timelineStats = useMemo(() => {
        const total = timeline.reduce((acc, curr) => {
            if (timelineMetric === 'revenue') return acc + curr.revenue;
            if (timelineMetric === 'weight') return acc + curr.weight_kg;
            return acc + curr.orders;
        }, 0);

        const avg = timeline.length > 0 ? total / timeline.length : 0;

        let peak = { label: 'None', val: 0 };
        timeline.forEach((t) => {
            const val =
                timelineMetric === 'revenue'
                    ? t.revenue
                    : timelineMetric === 'weight'
                      ? t.weight_kg
                      : t.orders;
            if (val > peak.val) {
                peak = { label: t.label, val };
            }
        });

        return { total, avg, peak };
    }, [timeline, timelineMetric]);

    // Growth badge renderer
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
        <>
            <Head title="Reports & Business Analytics" />

            <div className="space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Header Section */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <span className="flex size-8 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5]">
                                <BarChart3 className="size-4.5" />
                            </span>
                            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Business Reports & Analytics
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Real-time financial performance, volume throughput,
                            machine utilization, and retail sales.
                        </p>
                    </div>

                    {/* Toolbar Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Period Selector Tabs */}
                        <div className="inline-flex rounded-2xl border border-slate-200/80 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                            {(
                                [
                                    { key: 'today', label: 'Today' },
                                    { key: '7d', label: '7 Days' },
                                    { key: '30d', label: '30 Days' },
                                    { key: 'month', label: 'This Month' },
                                    { key: 'custom', label: 'Custom' },
                                ] as const
                            ).map((tab) => {
                                const isActive = period === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() =>
                                            handlePeriodChange(tab.key)
                                        }
                                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                                            isActive
                                                ? 'bg-[#01B5E5] text-white shadow-xs'
                                                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* CSV Export Button */}
                        <Button
                            variant="outline"
                            onClick={handleExportCsv}
                            className="cursor-pointer rounded-2xl border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:border-[#01B5E5] hover:bg-sky-50/50 hover:text-[#01B5E5] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                            <Download className="mr-1.5 size-3.5 text-[#01B5E5]" />
                            Export CSV
                        </Button>
                    </div>
                </div>

                {/* Period Active Range Info Banner */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-2 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-slate-900/50 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                        <Calendar className="size-3.5 text-[#01B5E5]" />
                        <span className="font-semibold">Active Period:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                            {filters.start_formatted} – {filters.end_formatted}
                        </span>
                        <span className="rounded-md bg-slate-200/60 px-1.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            {filters.comparison_label}
                        </span>
                    </div>
                    {period === 'custom' && (
                        <button
                            type="button"
                            onClick={() => setIsCustomDateOpen(true)}
                            className="cursor-pointer text-xs font-bold text-[#01B5E5] hover:underline"
                        >
                            Adjust Date Range
                        </button>
                    )}
                </div>

                {/* Primary KPI Cards */}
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
                                    {financial.gross_revenue.toLocaleString(
                                        'en-PH',
                                        {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        },
                                    )}
                                </span>
                                {renderGrowthBadge(growth.gross_revenue)}
                            </div>
                            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                <span>
                                    ₱
                                    {financial.unpaid_revenue.toLocaleString(
                                        'en-PH',
                                        { minimumFractionDigits: 2 },
                                    )}{' '}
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
                                <span>
                                    {operational.completed_count} completed
                                </span>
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

                {/* Interactive Timeline Bar Chart */}
                <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                    <TrendingUp className="size-3.5" />
                                </span>
                                <h2 className="text-base font-black text-slate-900 dark:text-white">
                                    Operations Timeline
                                </h2>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Continuous daily distribution over the selected
                                analytical window.
                            </p>
                        </div>

                        {/* Metric Toggle Tabs */}
                        <div className="inline-flex rounded-xl border border-slate-200/80 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-slate-800/60">
                            {(
                                [
                                    { key: 'revenue', label: 'Revenue (₱)' },
                                    { key: 'weight', label: 'Volume (KG)' },
                                    { key: 'orders', label: 'Orders Count' },
                                ] as const
                            ).map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setTimelineMetric(t.key)}
                                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                                        timelineMetric === t.key
                                            ? 'bg-white text-[#01B5E5] shadow-xs dark:bg-slate-900 dark:text-white'
                                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* SVG Bar Chart */}
                    <div className="mt-6">
                        {timeline.length === 0 ? (
                            <div className="flex h-56 items-center justify-center text-xs text-slate-400">
                                No records found for this timeframe.
                            </div>
                        ) : (
                            <div className="relative">
                                {/* Benchmark summary cards */}
                                <div className="mb-4 flex flex-wrap items-center gap-4 text-xs">
                                    <div className="rounded-xl bg-slate-50 px-3 py-1.5 dark:bg-slate-800/50">
                                        <span className="text-slate-400">
                                            Period Total:{' '}
                                        </span>
                                        <span className="font-bold text-slate-900 dark:text-white">
                                            {timelineMetric === 'revenue'
                                                ? `₱${timelineStats.total.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
                                                : timelineMetric === 'weight'
                                                  ? `${timelineStats.total.toLocaleString()} kg`
                                                  : `${timelineStats.total} orders`}
                                        </span>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-3 py-1.5 dark:bg-slate-800/50">
                                        <span className="text-slate-400">
                                            Daily Average:{' '}
                                        </span>
                                        <span className="font-bold text-slate-900 dark:text-white">
                                            {timelineMetric === 'revenue'
                                                ? `₱${timelineStats.avg.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
                                                : timelineMetric === 'weight'
                                                  ? `${timelineStats.avg.toFixed(1)} kg`
                                                  : `${timelineStats.avg.toFixed(1)} orders`}
                                        </span>
                                    </div>
                                    <div className="rounded-xl bg-sky-50/70 px-3 py-1.5 dark:bg-sky-950/30">
                                        <span className="text-[#01B5E5]">
                                            Peak Day:{' '}
                                        </span>
                                        <span className="font-bold text-[#01B5E5]">
                                            {timelineStats.peak.label} (
                                            {timelineMetric === 'revenue'
                                                ? `₱${timelineStats.peak.val.toLocaleString('en-PH', { minimumFractionDigits: 0 })}`
                                                : timelineMetric === 'weight'
                                                  ? `${timelineStats.peak.val} kg`
                                                  : `${timelineStats.peak.val} orders`}
                                            )
                                        </span>
                                    </div>
                                </div>

                                {/* Bars Container */}
                                <div className="flex h-52 items-end gap-1.5 pt-6 sm:gap-2">
                                    {timeline.map((point, idx) => {
                                        const val =
                                            timelineMetric === 'revenue'
                                                ? point.revenue
                                                : timelineMetric === 'weight'
                                                  ? point.weight_kg
                                                  : point.orders;

                                        const heightPercent = Math.max(
                                            (val / maxTimelineVal) * 100,
                                            4,
                                        );
                                        const isHovered =
                                            hoveredTimelineIndex === idx;

                                        return (
                                            <div
                                                key={point.date}
                                                onMouseEnter={() =>
                                                    setHoveredTimelineIndex(idx)
                                                }
                                                onMouseLeave={() =>
                                                    setHoveredTimelineIndex(
                                                        null,
                                                    )
                                                }
                                                className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
                                            >
                                                {/* Tooltip on hover */}
                                                {isHovered && (
                                                    <div className="pointer-events-none absolute -top-14 z-20 rounded-xl bg-slate-900 px-2.5 py-1.5 text-center text-[10px] whitespace-nowrap text-white shadow-lg dark:bg-slate-800">
                                                        <div className="font-bold">
                                                            {point.label} (
                                                            {point.day_name})
                                                        </div>
                                                        <div className="text-sky-300">
                                                            ₱
                                                            {point.revenue.toLocaleString(
                                                                'en-PH',
                                                                {
                                                                    minimumFractionDigits: 2,
                                                                },
                                                            )}{' '}
                                                            • {point.weight_kg}{' '}
                                                            kg • {point.orders}{' '}
                                                            orders
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Bar Column */}
                                                <div className="flex h-full w-full items-end justify-center">
                                                    <div
                                                        style={{
                                                            height: `${heightPercent}%`,
                                                        }}
                                                        className={`w-full max-w-[42px] rounded-t-lg transition-all duration-200 ${
                                                            isHovered
                                                                ? 'scale-y-[1.02] bg-[#01B5E5] shadow-md shadow-[#01B5E5]/20'
                                                                : 'bg-[#01B5E5]/75 hover:bg-[#01B5E5]'
                                                        }`}
                                                    />
                                                </div>

                                                {/* Bottom Date Label */}
                                                <span className="mt-2 max-w-full truncate text-[10px] font-bold text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white">
                                                    {point.label}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Service Intelligence & Payment Modes */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Service Mode Breakdown (Drop-off vs Self-service) */}
                    <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                    Fulfillment Modes
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Drop-off service vs. Self-service DIY
                                </p>
                            </div>
                            <span className="flex size-7 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                <Layers className="size-4" />
                            </span>
                        </div>

                        <div className="mt-5 space-y-4">
                            {/* Stacked percentage bar */}
                            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                    style={{
                                        width: `${service_modes.drop_off.percentage}%`,
                                    }}
                                    className="h-full bg-[#01B5E5] transition-all"
                                    title={`Drop-off: ${service_modes.drop_off.percentage}%`}
                                />
                                <div
                                    style={{
                                        width: `${service_modes.self_service.percentage}%`,
                                    }}
                                    className="h-full bg-amber-500 transition-all"
                                    title={`Self-Service: ${service_modes.self_service.percentage}%`}
                                />
                            </div>

                            {/* Drop-off Card */}
                            <div className="rounded-2xl border border-sky-100/70 bg-sky-50/40 p-3 dark:border-sky-900/30 dark:bg-sky-950/20">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="size-2.5 rounded-full bg-[#01B5E5]" />
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                            {service_modes.drop_off.label}
                                        </span>
                                    </div>
                                    <span className="text-xs font-black text-[#01B5E5]">
                                        {service_modes.drop_off.percentage}%
                                    </span>
                                </div>
                                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                    <span>
                                        {service_modes.drop_off.count} bookings
                                        • {service_modes.drop_off.weight_kg} kg
                                    </span>
                                    <span className="font-bold text-slate-900 dark:text-white">
                                        ₱
                                        {service_modes.drop_off.revenue.toLocaleString(
                                            'en-PH',
                                            { minimumFractionDigits: 2 },
                                        )}
                                    </span>
                                </div>
                            </div>

                            {/* Self-service Card */}
                            <div className="rounded-2xl border border-amber-100/70 bg-amber-50/40 p-3 dark:border-amber-900/30 dark:bg-amber-950/20">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="size-2.5 rounded-full bg-amber-500" />
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                            {service_modes.self_service.label}
                                        </span>
                                    </div>
                                    <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                                        {service_modes.self_service.percentage}%
                                    </span>
                                </div>
                                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                    <span>
                                        {service_modes.self_service.count}{' '}
                                        bookings •{' '}
                                        {service_modes.self_service.weight_kg}{' '}
                                        kg
                                    </span>
                                    <span className="font-bold text-slate-900 dark:text-white">
                                        ₱
                                        {service_modes.self_service.revenue.toLocaleString(
                                            'en-PH',
                                            { minimumFractionDigits: 2 },
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Service Tier Distribution */}
                    <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                    Service Tier Mix
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Breakdown across wash and dry packages
                                </p>
                            </div>
                            <span className="flex size-7 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                <Zap className="size-4" />
                            </span>
                        </div>

                        <div className="mt-4 space-y-3">
                            {service_tiers.map((tier) => (
                                <div
                                    key={tier.service_type}
                                    className="space-y-1"
                                >
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold text-slate-700 dark:text-slate-300">
                                            {tier.label}
                                        </span>
                                        <span className="font-medium text-slate-500">
                                            {tier.count} orders (
                                            {tier.percentage}%)
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                            <div
                                                style={{
                                                    width: `${tier.percentage}%`,
                                                }}
                                                className="h-full rounded-full bg-[#01B5E5]"
                                            />
                                        </div>
                                        <span className="w-18 text-right text-[11px] font-bold text-slate-900 dark:text-white">
                                            ₱
                                            {tier.revenue.toLocaleString(
                                                'en-PH',
                                                { minimumFractionDigits: 0 },
                                            )}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Payment Gateways / Methods */}
                    <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                    Payment Channels
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Realized receipts by payment mode
                                </p>
                            </div>
                            <span className="flex size-7 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <Banknote className="size-4" />
                            </span>
                        </div>

                        <div className="mt-5 space-y-3.5">
                            {financial.payment_methods.map((pm) => (
                                <div
                                    key={pm.method}
                                    className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                            {pm.label}
                                        </span>
                                        <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                                            {pm.percentage}%
                                        </span>
                                    </div>
                                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700">
                                        <div
                                            style={{
                                                width: `${pm.percentage}%`,
                                            }}
                                            className="h-full bg-emerald-500"
                                        />
                                    </div>
                                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                        <span>{pm.count} transactions</span>
                                        <span className="font-bold text-slate-900 dark:text-white">
                                            ₱
                                            {pm.total.toLocaleString('en-PH', {
                                                minimumFractionDigits: 2,
                                            })}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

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
                                        {/* Label for selected key hours */}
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
                                    Throughput and cycles completed per
                                    commercial unit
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
                                            (m.period_cycles /
                                                maxMachineCycles) *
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
                                                    style={{
                                                        width: `${percent}%`,
                                                    }}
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
                                    Best-selling detergents, softeners, and
                                    bleach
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

            {/* Custom Date Range Modal */}
            <CustomDateModal
                open={isCustomDateOpen}
                onOpenChange={setIsCustomDateOpen}
                startDate={filters.start_date}
                endDate={filters.end_date}
                onApply={handleApplyCustomDate}
            />
        </>
    );
}
