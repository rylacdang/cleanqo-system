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
                                                    • {point.weight_kg} kg •{' '}
                                                    {point.orders} orders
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
    );
}
