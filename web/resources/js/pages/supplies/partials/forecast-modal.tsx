import {
    AlertCircle,
    AlertTriangle,
    Calendar,
    CheckCircle2,
    Clock,
    HelpCircle,
    RefreshCw,
    Search,
    Sparkles,
    TrendingDown,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { forecast } from '@/routes/supplies';
import type {
    ForecastUrgency,
    SupplyForecastData,
    SupplyForecastItem,
    SupplyForecastResponse,
} from '@/types/supply';

interface ForecastModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function ForecastModal({
    open,
    onOpenChange,
}: ForecastModalProps) {
    const [data, setData] = useState<SupplyForecastData | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [urgencyFilter, setUrgencyFilter] = useState<
        'all' | 'needs_action' | ForecastUrgency
    >('all');

    const fetchForecast = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const url = forecast.url();
            const response = await fetch(url, {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            if (response.status === 429) {
                setError(
                    'Forecast rate limit reached (max 5 requests/hour). Please wait before refreshing.',
                );
                setIsLoading(false);
                return;
            }

            if (!response.ok) {
                throw new Error(`Server returned status ${response.status}`);
            }

            const json: SupplyForecastResponse = await response.json();
            if (json.success && json.data) {
                setData(json.data);
            } else {
                throw new Error(
                    json.message || 'Failed to parse forecast data.',
                );
            }
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'An unexpected error occurred while fetching the forecast.';
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    // Auto-fetch on modal open if not already fetched
    useEffect(() => {
        if (open && !data && !isLoading) {
            void fetchForecast();
        }
    }, [open]);

    // Metrics counts
    const counts = useMemo(() => {
        if (!data?.forecasts)
            return { critical: 0, urgent: 0, normal: 0, safe: 0, total: 0 };
        return {
            critical: data.forecasts.filter((f) => f.urgency === 'critical')
                .length,
            urgent: data.forecasts.filter((f) => f.urgency === 'urgent').length,
            normal: data.forecasts.filter((f) => f.urgency === 'normal').length,
            safe: data.forecasts.filter((f) => f.urgency === 'safe').length,
            total: data.forecasts.length,
        };
    }, [data]);

    const hasRestockNeeds = counts.critical > 0 || counts.urgent > 0;

    // Filtered forecasts
    const filteredForecasts = useMemo(() => {
        if (!data?.forecasts) return [];

        return data.forecasts.filter((item) => {
            const matchesSearch =
                item.supply_name
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                item.category.toLowerCase().includes(searchTerm.toLowerCase());

            if (!matchesSearch) return false;

            if (urgencyFilter === 'all') return true;
            if (urgencyFilter === 'needs_action') {
                return item.urgency === 'critical' || item.urgency === 'urgent';
            }
            return item.urgency === urgencyFilter;
        });
    }, [data, searchTerm, urgencyFilter]);

    const getUrgencyBadge = (urgency: ForecastUrgency) => {
        switch (urgency) {
            case 'critical':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 sm:gap-1.5 sm:px-2.5 sm:text-[11px] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                        <AlertCircle className="size-2.5 shrink-0 text-rose-600 sm:size-3" />
                        <span>
                            Critical{' '}
                            <span className="hidden sm:inline">
                                (&lt; 3 Days)
                            </span>
                        </span>
                    </span>
                );
            case 'urgent':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 sm:gap-1.5 sm:px-2.5 sm:text-[11px] dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                        <AlertTriangle className="size-2.5 shrink-0 text-amber-600 sm:size-3" />
                        <span>
                            Urgent{' '}
                            <span className="hidden sm:inline">(3–7 Days)</span>
                        </span>
                    </span>
                );
            case 'normal':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-sky-700 sm:gap-1.5 sm:px-2.5 sm:text-[11px] dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300">
                        <Clock className="size-2.5 shrink-0 text-sky-600 sm:size-3" />
                        <span>
                            Normal{' '}
                            <span className="hidden sm:inline">
                                (7–14 Days)
                            </span>
                        </span>
                    </span>
                );
            case 'safe':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 sm:gap-1.5 sm:px-2.5 sm:text-[11px] dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 className="size-2.5 shrink-0 text-emerald-600 sm:size-3" />
                        <span>
                            Safe{' '}
                            <span className="hidden sm:inline">
                                (&gt; 14 Days)
                            </span>
                        </span>
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 sm:gap-1.5 sm:px-2.5 sm:text-[11px] dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">
                        <HelpCircle className="size-2.5 shrink-0 text-slate-400 sm:size-3" />
                        <span>No Usage</span>
                    </span>
                );
        }
    };

    const formatDate = (dateStr: string | null) => {
        if (!dateStr) return 'N/A';
        try {
            const d = new Date(dateStr);
            return d.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
            });
        } catch {
            return dateStr;
        }
    };

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            maxWidth="3xl"
            className="h-[88dvh] max-h-[92dvh] w-full sm:h-[88vh] sm:max-h-[90vh]"
            footerClassName="px-3.5 py-2.5 sm:px-6 sm:py-3.5"
            icon={Sparkles}
            title="AI Supply Restock Forecasting"
            description="Smart restock predictions based on 90-day booking item consumption trends and live inventory levels."
            footer={
                <div className="flex w-full items-center justify-between gap-2">
                    <div className="min-w-0 truncate text-[10px] text-slate-400 sm:text-[11px]">
                        {data?.generated_at && (
                            <span>
                                Updated:{' '}
                                {new Date(data.generated_at).toLocaleTimeString(
                                    [],
                                    { hour: '2-digit', minute: '2-digit' },
                                )}
                            </span>
                        )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void fetchForecast()}
                            disabled={isLoading}
                            className="h-7 gap-1 rounded-xl px-2.5 text-[11px] font-semibold sm:h-8 sm:gap-1.5 sm:px-3 sm:text-xs"
                        >
                            <RefreshCw
                                className={`size-3 sm:size-3.5 ${isLoading ? 'animate-spin' : ''}`}
                            />
                            <span>Refresh</span>
                        </Button>
                        <Button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            className="h-7 rounded-xl bg-slate-900 px-3 text-[11px] font-bold text-white hover:bg-slate-800 sm:h-8 sm:px-4 sm:text-xs dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                        >
                            Close
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-3 pt-1.5 sm:space-y-4 sm:pt-2">
                {/* AI Executive Summary Card */}
                {data?.summary && (
                    <div className="overflow-hidden rounded-2xl border border-sky-500/20 bg-gradient-to-br from-sky-500/5 via-sky-500/10 to-indigo-500/5 p-3.5 sm:p-5 dark:border-sky-500/30 dark:from-sky-950/30 dark:via-slate-900 dark:to-indigo-950/20">
                        <div className="flex items-center justify-between gap-3 sm:gap-4">
                            {/* Left: Summary and Urgency Pills */}
                            <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex items-center gap-1.5">
                                    <h3 className="text-xs font-extrabold tracking-tight text-slate-900 uppercase sm:text-sm dark:text-white">
                                        AI Restock Assessment
                                    </h3>
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#01B5E5]/15 px-2 py-0.5 text-[9px] font-black text-[#01B5E5]">
                                        <Sparkles className="size-2.5" />
                                        AI Advisor
                                    </span>
                                </div>

                                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                                    {data.summary}
                                </p>

                                {/* Urgency Pill Counters */}
                                <div className="flex flex-wrap items-center gap-1.5 pt-1 sm:gap-2">
                                    {counts.critical > 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setUrgencyFilter('critical')
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-700 transition hover:bg-rose-500/20 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px] dark:text-rose-300"
                                        >
                                            <span className="size-1.5 rounded-full bg-rose-500" />
                                            {counts.critical} Critical
                                        </button>
                                    )}
                                    {counts.urgent > 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setUrgencyFilter('urgent')
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 transition hover:bg-amber-500/20 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px] dark:text-amber-300"
                                        >
                                            <span className="size-1.5 rounded-full bg-amber-500" />
                                            {counts.urgent} Urgent
                                        </button>
                                    )}
                                    {counts.normal > 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setUrgencyFilter('normal')
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-700 transition hover:bg-sky-500/20 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px] dark:text-sky-300"
                                        >
                                            <span className="size-1.5 rounded-full bg-sky-500" />
                                            {counts.normal} Normal
                                        </button>
                                    )}
                                    {counts.safe > 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setUrgencyFilter('safe')
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-500/20 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px] dark:text-emerald-300"
                                        >
                                            <span className="size-1.5 rounded-full bg-emerald-500" />
                                            {counts.safe} Safe
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Right: Mascot hidden on mobile, visible on desktop with tight gap to text */}
                            <div className="hidden shrink-0 items-center justify-end md:-my-3 md:-mr-3 md:-ml-8 md:flex lg:-ml-12">
                                <img
                                    src={
                                        hasRestockNeeds
                                            ? '/img/mascot/mascot-supplies-sad.avif'
                                            : '/img/mascot/mascot-supplies-happy.avif'
                                    }
                                    alt={
                                        hasRestockNeeds
                                            ? 'CleanQo Restock Needed'
                                            : 'CleanQo Supplies Healthy'
                                    }
                                    className="w-auto object-contain drop-shadow-md md:h-42 lg:h-44"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Search & Filter Toolbar */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400" />
                        <Input
                            type="text"
                            placeholder="Search forecast results..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="h-8 rounded-xl border-slate-200 pl-8 text-xs dark:border-slate-800"
                        />
                    </div>

                    <div className="flex [scrollbar-width:none] items-center gap-1 overflow-x-auto pb-1 [-ms-overflow-style:none] sm:pb-0 [&::-webkit-scrollbar]:hidden">
                        <button
                            type="button"
                            onClick={() => setUrgencyFilter('all')}
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-bold whitespace-nowrap transition-all sm:text-[11px] ${
                                urgencyFilter === 'all'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                        >
                            All ({counts.total})
                        </button>
                        {(counts.critical > 0 || counts.urgent > 0) && (
                            <button
                                type="button"
                                onClick={() => setUrgencyFilter('needs_action')}
                                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold whitespace-nowrap transition-all sm:text-[11px] ${
                                    urgencyFilter === 'needs_action'
                                        ? 'bg-amber-600 text-white shadow-xs'
                                        : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300'
                                }`}
                            >
                                Needs Restock ({counts.critical + counts.urgent}
                                )
                            </button>
                        )}
                        {counts.normal > 0 && (
                            <button
                                type="button"
                                onClick={() => setUrgencyFilter('normal')}
                                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold whitespace-nowrap transition-all sm:text-[11px] ${
                                    urgencyFilter === 'normal'
                                        ? 'bg-sky-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                            >
                                Normal ({counts.normal})
                            </button>
                        )}
                        {counts.safe > 0 && (
                            <button
                                type="button"
                                onClick={() => setUrgencyFilter('safe')}
                                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold whitespace-nowrap transition-all sm:text-[11px] ${
                                    urgencyFilter === 'safe'
                                        ? 'bg-emerald-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                            >
                                Safe ({counts.safe})
                            </button>
                        )}
                    </div>
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                        <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                        <div className="flex-1">
                            <p className="font-semibold">{error}</p>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => void fetchForecast()}
                                className="mt-2 h-7 rounded-lg border-rose-300 text-xs font-bold text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:text-rose-200"
                            >
                                Retry
                            </Button>
                        </div>
                    </div>
                )}

                {/* Loading State */}
                {isLoading && !data && (
                    <div className="flex flex-col items-center justify-center py-10 text-center sm:py-14">
                        <div className="relative mb-4">
                            {/* Ambient glow behind mascot */}
                            <div className="absolute -inset-4 animate-pulse rounded-full bg-[#01B5E5]/20 blur-xl" />
                            <img
                                src="/img/mascot/side-angle-pose.avif"
                                alt="CleanQo AI Mascot"
                                className="relative h-28 w-auto animate-bounce object-contain drop-shadow-xl sm:h-36"
                                style={{ animationDuration: '2.5s' }}
                            />
                            <div className="absolute -right-2 -bottom-1 flex size-7 items-center justify-center rounded-full bg-[#01B5E5] text-white shadow-md ring-2 ring-white dark:ring-slate-900">
                                <Sparkles className="size-3.5 animate-spin" />
                            </div>
                        </div>
                        <h4 className="text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                            Calculating AI Restock Forecast...
                        </h4>
                        <p className="mt-1 max-w-xs text-[11px] text-slate-500 sm:max-w-sm sm:text-xs dark:text-slate-400">
                            Bubble Buddy is analyzing 90-day booking velocity,
                            burn rates, and restock timelines.
                        </p>
                    </div>
                )}

                {/* Forecast Cards List */}
                {!isLoading && filteredForecasts.length === 0 && !error && (
                    <div className="flex flex-col items-center justify-center py-10 text-center sm:py-12">
                        <div className="relative mb-3">
                            <img
                                src={
                                    hasRestockNeeds && counts.total > 0
                                        ? '/img/mascot/mascot-supplies-sad.avif'
                                        : '/img/mascot/mascot-supplies-happy.avif'
                                }
                                alt={
                                    hasRestockNeeds && counts.total > 0
                                        ? 'CleanQo Restock Needed'
                                        : 'CleanQo Stock Healthy'
                                }
                                className="h-24 w-auto object-contain drop-shadow-md sm:h-28"
                            />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 sm:text-sm dark:text-white">
                            {counts.total === 0
                                ? 'All Supplies Fully Stocked!'
                                : 'No supplies matching this filter'}
                        </h4>
                        <p className="mt-1 max-w-sm text-[11px] text-slate-500 dark:text-slate-400">
                            {counts.total === 0
                                ? 'All inventory items are currently well-stocked with no predicted run-out risks.'
                                : 'Try selecting another filter or clearing your search term.'}
                        </p>
                    </div>
                )}

                <div className="space-y-2.5 pb-2 sm:space-y-3">
                    {filteredForecasts.map((item: SupplyForecastItem) => (
                        <div
                            key={item.supply_id}
                            className={`rounded-2xl border p-3 transition-all sm:p-4 ${
                                item.urgency === 'critical'
                                    ? 'border-rose-200 bg-rose-50/30 dark:border-rose-900/50 dark:bg-rose-950/10'
                                    : item.urgency === 'urgent'
                                      ? 'border-amber-200 bg-amber-50/30 dark:border-amber-900/50 dark:bg-amber-950/10'
                                      : 'border-slate-100 bg-white hover:border-slate-200 dark:border-slate-800 dark:bg-slate-900/80'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-2.5">
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2">
                                        <h4 className="text-xs font-extrabold break-words text-slate-900 sm:text-sm dark:text-white">
                                            {item.supply_name}
                                        </h4>
                                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-500 uppercase sm:bg-transparent sm:p-0 sm:text-[10px] sm:text-slate-400 dark:bg-slate-800 dark:text-slate-400 sm:dark:bg-transparent">
                                            {item.category}
                                        </span>
                                    </div>
                                </div>
                                <div className="shrink-0">
                                    {getUrgencyBadge(item.urgency)}
                                </div>
                            </div>

                            {/* Metrics Bento Grid */}
                            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:mt-3 sm:grid-cols-4 sm:gap-2.5">
                                {/* Current Stock */}
                                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2 sm:p-2.5 dark:border-slate-800/60 dark:bg-slate-800/40">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase sm:text-[10px]">
                                        Current Stock
                                    </span>
                                    <div className="mt-0.5 truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                                        {item.current_stock}{' '}
                                        <span className="text-[9px] font-normal text-slate-400 sm:text-[10px]">
                                            {item.unit}
                                        </span>
                                    </div>
                                    <span className="block truncate text-[9px] text-slate-400 sm:text-[10px]">
                                        Alert at {item.min_stock_alert}
                                    </span>
                                </div>

                                {/* Daily Usage */}
                                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2 sm:p-2.5 dark:border-slate-800/60 dark:bg-slate-800/40">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase sm:text-[10px]">
                                        Avg Daily Burn
                                    </span>
                                    <div className="mt-0.5 truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                                        {item.avg_daily_usage}{' '}
                                        <span className="text-[9px] font-normal text-slate-400 sm:text-[10px]">
                                            {item.unit}/day
                                        </span>
                                    </div>
                                    <span className="block truncate text-[9px] text-slate-400 sm:text-[10px]">
                                        Based on bookings
                                    </span>
                                </div>

                                {/* Days Until Out */}
                                <div
                                    className={`rounded-xl border p-2 sm:p-2.5 ${
                                        item.urgency === 'critical'
                                            ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                                            : item.urgency === 'urgent'
                                              ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                                              : 'border-slate-100 bg-slate-50/60 text-slate-900 dark:border-slate-800/60 dark:bg-slate-800/40 dark:text-white'
                                    }`}
                                >
                                    <span className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase sm:text-[10px]">
                                        <TrendingDown className="size-2.5 sm:size-3" />
                                        Est. Run-Out
                                    </span>
                                    <div className="mt-0.5 truncate text-xs font-extrabold sm:text-sm">
                                        {item.estimated_days_until_stockout !==
                                        null
                                            ? `${item.estimated_days_until_stockout} Days`
                                            : 'No burn rate'}
                                    </div>
                                    <span className="block truncate text-[9px] opacity-75 sm:text-[10px]">
                                        {item.estimated_days_until_stockout !==
                                            null &&
                                        item.estimated_days_until_stockout <= 0
                                            ? 'Depleted now'
                                            : item.estimated_days_until_stockout !==
                                                null
                                              ? `Until 0 ${item.unit}`
                                              : 'Safe catalog item'}
                                    </span>
                                </div>

                                {/* Recommended Restock */}
                                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2 sm:p-2.5 dark:border-slate-800/60 dark:bg-slate-800/40">
                                    <span className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase sm:text-[10px]">
                                        <Calendar className="size-2.5 text-[#01B5E5] sm:size-3" />
                                        Restock By
                                    </span>
                                    <div className="mt-0.5 truncate text-xs font-extrabold text-[#01B5E5] sm:text-sm">
                                        {item.recommended_restock_date
                                            ? formatDate(
                                                  item.recommended_restock_date,
                                              )
                                            : 'As needed'}
                                    </div>
                                    <span className="block truncate text-[9px] text-slate-500 sm:text-[10px] dark:text-slate-400">
                                        {item.suggested_restock_quantity
                                            ? `Order +${item.suggested_restock_quantity} ${item.unit}`
                                            : 'Stock is healthy'}
                                    </span>
                                </div>
                            </div>

                            {/* AI Recommendation Bubble */}
                            {item.recommendation && (
                                <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-slate-50/90 p-2 text-[10px] leading-relaxed text-slate-600 sm:mt-2.5 sm:px-3 sm:py-2 sm:text-[11px] dark:bg-slate-800/60 dark:text-slate-300">
                                    <div className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#01B5E5]/15 p-0.5">
                                        <img
                                            src="/img/mascot/dynamic-pose-action.avif"
                                            alt="CleanQo Mascot"
                                            className="size-full object-contain"
                                        />
                                    </div>
                                    <span className="break-words">
                                        {item.recommendation}
                                    </span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </BaseModal>
    );
}
