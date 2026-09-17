import { TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TimelinePoint } from '@/types/report';

interface ReportsTimelineChartProps {
    timeline: TimelinePoint[];
}

export default function ReportsTimelineChart({
    timeline,
}: ReportsTimelineChartProps) {
    const [timelineMetric, setTimelineMetric] = useState<
        'revenue' | 'weight' | 'orders'
    >('revenue');
    const [hoveredTimelineIndex, setHoveredTimelineIndex] = useState<
        number | null
    >(null);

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

    return (
        <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="flex size-6 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5] sm:size-7 sm:rounded-xl">
                            <TrendingUp className="size-3.5 sm:size-4" />
                        </span>
                        <h2 className="text-sm font-black text-slate-900 sm:text-base dark:text-white">
                            Operations Timeline
                        </h2>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                        Continuous daily distribution over the selected
                        analytical window.
                    </p>
                </div>

                {/* Metric Toggle Tabs */}
                <div className="inline-flex w-full justify-between rounded-xl border border-slate-200/80 bg-slate-50 p-0.5 sm:w-auto sm:justify-start dark:border-slate-800 dark:bg-slate-800/60">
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
                            className={`flex-1 cursor-pointer rounded-lg px-2 py-1 text-center text-[11px] font-bold transition-all sm:flex-initial sm:px-2.5 sm:text-xs ${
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
            <div className="mt-4 sm:mt-6">
                {timeline.length === 0 ? (
                    <div className="flex h-48 items-center justify-center text-xs text-slate-400 sm:h-56">
                        No records found for this timeframe.
                    </div>
                ) : (
                    <div className="relative">
                        {/* Benchmark summary cards */}
                        <div className="mb-4 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 sm:gap-3">
                            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 sm:block sm:py-2 dark:bg-slate-800/50">
                                <span className="text-[11px] text-slate-400 sm:text-xs">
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
                            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 sm:block sm:py-2 dark:bg-slate-800/50">
                                <span className="text-[11px] text-slate-400 sm:text-xs">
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
                            <div className="flex items-center justify-between rounded-xl bg-sky-50/70 px-3 py-1.5 sm:block sm:py-2 dark:bg-sky-950/30">
                                <span className="text-[11px] text-[#01B5E5] sm:text-xs">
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
                        <div className="relative flex h-52 scrollbar-none items-end gap-1 overflow-x-auto pt-14 pb-1 sm:h-60 sm:gap-2 sm:pt-16">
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
                                const isHovered = hoveredTimelineIndex === idx;

                                return (
                                    <div
                                        key={point.date}
                                        onMouseEnter={() =>
                                            setHoveredTimelineIndex(idx)
                                        }
                                        onMouseLeave={() =>
                                            setHoveredTimelineIndex(null)
                                        }
                                        className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
                                    >
                                        {/* Tooltip on hover */}
                                        {isHovered && (
                                            <div
                                                className={`pointer-events-none absolute top-1 z-30 rounded-xl bg-slate-900 px-3 py-1.5 text-center text-[10.5px] whitespace-nowrap text-white shadow-xl ring-1 ring-white/10 dark:bg-slate-800 ${
                                                    idx === 0
                                                        ? 'left-0'
                                                        : idx >=
                                                            timeline.length - 2
                                                          ? 'right-0'
                                                          : 'left-1/2 -translate-x-1/2'
                                                }`}
                                            >
                                                <div className="font-extrabold text-white">
                                                    {point.label} (
                                                    {point.day_name})
                                                </div>
                                                <div className="mt-0.5 font-bold text-sky-300">
                                                    ₱
                                                    {point.revenue.toLocaleString(
                                                        'en-PH',
                                                        {
                                                            minimumFractionDigits: 2,
                                                        },
                                                    )}{' '}
                                                    <span className="font-normal text-slate-400">
                                                        •
                                                    </span>{' '}
                                                    {point.weight_kg} kg{' '}
                                                    <span className="font-normal text-slate-400">
                                                        •
                                                    </span>{' '}
                                                    {point.orders} orders
                                                </div>
                                            </div>
                                        )}

                                        {/* Bar Column */}
                                        <div className="flex h-[calc(100%-46px)] w-full items-end justify-center">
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
                                        <span className="mt-1.5 max-w-full truncate text-[9px] font-bold text-slate-400 group-hover:text-slate-900 sm:mt-2 sm:text-[10px] dark:group-hover:text-white">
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
    );
}
