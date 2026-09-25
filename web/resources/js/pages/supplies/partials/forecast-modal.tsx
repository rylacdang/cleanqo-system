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
import { Spinner } from '@/components/ui/spinner';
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
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                        <AlertCircle className="size-3 text-rose-600" />
                        Critical (&lt; 3 Days)
                    </span>
                );
            case 'urgent':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                        <AlertTriangle className="size-3 text-amber-600" />
                        Urgent (3–7 Days)
                    </span>
                );
            case 'normal':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300">
                        <Clock className="size-3 text-sky-600" />
                        Normal (7–14 Days)
                    </span>
                );
            case 'safe':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 className="size-3 text-emerald-600" />
                        Safe (&gt; 14 Days)
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">
                        <HelpCircle className="size-3 text-slate-400" />
                        No Recent Usage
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
            className="h-[86vh] max-h-[92vh] sm:h-[88vh]"
            icon={Sparkles}
            title="AI Supply Restock Forecasting"
            description="Smart restock predictions based on 90-day booking item consumption trends and live inventory levels."
            footer={
                <div className="flex w-full items-center justify-between">
                    <div className="text-[11px] text-slate-400">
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
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void fetchForecast()}
                            disabled={isLoading}
                            className="h-8 gap-1.5 rounded-xl text-xs font-semibold"
                        >
                            <RefreshCw
                                className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`}
                            />
                            <span>Refresh</span>
                        </Button>
                        <Button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            className="h-8 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                        >
                            Close
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-4 pt-2">
                {/* AI Executive Summary Card */}
                {data?.summary && (
                    <div className="relative overflow-hidden rounded-2xl border border-sky-500/20 bg-gradient-to-br from-sky-500/5 via-sky-500/10 to-indigo-500/5 p-4 sm:p-5 dark:border-sky-500/30 dark:from-sky-950/30 dark:via-slate-900 dark:to-indigo-950/20">
                        <div className="flex items-start gap-3">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#01B5E5]/20 text-[#01B5E5]">
                                <Sparkles className="size-4" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-xs font-extrabold tracking-tight text-slate-900 uppercase sm:text-sm dark:text-white">
                                    AI Restock Assessment
                                </h3>
                                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                                    {data.summary}
                                </p>
                            </div>
                        </div>

                        {/* Urgency Pill Counters */}
                        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-sky-500/10 pt-2 dark:border-sky-500/20">
                            {counts.critical > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setUrgencyFilter('critical')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
                                >
                                    <span className="size-1.5 rounded-full bg-rose-500" />
                                    {counts.critical} Critical
                                </button>
                            )}
                            {counts.urgent > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setUrgencyFilter('urgent')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                                >
                                    <span className="size-1.5 rounded-full bg-amber-500" />
                                    {counts.urgent} Urgent
                                </button>
                            )}
                            {counts.normal > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setUrgencyFilter('normal')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/10 px-2.5 py-1 text-[11px] font-bold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
                                >
                                    <span className="size-1.5 rounded-full bg-sky-500" />
                                    {counts.normal} Normal
                                </button>
                            )}
                            {counts.safe > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setUrgencyFilter('safe')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                                >
                                    <span className="size-1.5 rounded-full bg-emerald-500" />
                                    {counts.safe} Safe
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Search & Filter Toolbar */}
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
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

                    <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                        <button
                            type="button"
                            onClick={() => setUrgencyFilter('all')}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-all ${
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
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-all ${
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
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-all ${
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
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-all ${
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
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="relative mb-3 flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-[#01B5E5]">
                            <Sparkles className="size-6 animate-pulse" />
                            <Spinner className="absolute -top-1 -right-1 size-4 text-[#01B5E5]" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                            Generating AI Restock Forecast...
                        </h4>
                        <p className="mt-1 max-w-sm text-[11px] text-slate-500 dark:text-slate-400">
                            Analyzing recent consumption patterns, run-out
                            velocity, and lead times with AI.
                        </p>
                    </div>
                )}

                {/* Forecast Cards List */}
                {!isLoading && filteredForecasts.length === 0 && !error && (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                            <CheckCircle2 className="size-6" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                            {counts.total === 0
                                ? 'No Restock Issues Detected'
                                : 'No supplies matching this filter'}
                        </h4>
                        <p className="mt-1 max-w-sm text-[11px] text-slate-500 dark:text-slate-400">
                            {counts.total === 0
                                ? 'All inventory items are currently well-stocked with no predicted run-out risks.'
                                : 'Try selecting another filter or clearing your search term.'}
                        </p>
                    </div>
                )}

                <div className="space-y-3 pb-2">
                    {filteredForecasts.map((item: SupplyForecastItem) => (
                        <div
                            key={item.supply_id}
                            className={`rounded-2xl border p-3.5 transition-all sm:p-4 ${
                                item.urgency === 'critical'
                                    ? 'border-rose-200 bg-rose-50/30 dark:border-rose-900/50 dark:bg-rose-950/10'
                                    : item.urgency === 'urgent'
                                      ? 'border-amber-200 bg-amber-50/30 dark:border-amber-900/50 dark:bg-amber-950/10'
                                      : 'border-slate-100 bg-white hover:border-slate-200 dark:border-slate-800 dark:bg-slate-900/80'
                            }`}
                        >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h4 className="text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                                            {item.supply_name}
                                        </h4>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                                            ({item.category})
                                        </span>
                                    </div>
                                </div>
                                <div className="shrink-0">
                                    {getUrgencyBadge(item.urgency)}
                                </div>
                            </div>

                            {/* Metrics Bento Grid */}
                            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
                                {/* Current Stock */}
                                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 dark:border-slate-800/60 dark:bg-slate-800/40">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                                        Current Stock
                                    </span>
                                    <div className="mt-0.5 text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                                        {item.current_stock}{' '}
                                        <span className="text-[10px] font-normal text-slate-400">
                                            {item.unit}
                                        </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400">
                                        Alert at {item.min_stock_alert}
                                    </span>
                                </div>

                                {/* Daily Usage */}
                                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 dark:border-slate-800/60 dark:bg-slate-800/40">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                                        Avg Daily Burn
                                    </span>
                                    <div className="mt-0.5 text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                                        {item.avg_daily_usage}{' '}
                                        <span className="text-[10px] font-normal text-slate-400">
                                            {item.unit}/day
                                        </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400">
                                        Based on bookings
                                    </span>
                                </div>

                                {/* Days Until Out */}
                                <div
                                    className={`rounded-xl border p-2.5 ${
                                        item.urgency === 'critical'
                                            ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                                            : item.urgency === 'urgent'
                                              ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                                              : 'border-slate-100 bg-slate-50/60 text-slate-900 dark:border-slate-800/60 dark:bg-slate-800/40 dark:text-white'
                                    }`}
                                >
                                    <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                                        <TrendingDown className="size-3" />
                                        Estimated Run-Out
                                    </span>
                                    <div className="mt-0.5 text-xs font-extrabold sm:text-sm">
                                        {item.estimated_days_until_stockout !==
                                        null
                                            ? `${item.estimated_days_until_stockout} Days`
                                            : 'No burn rate'}
                                    </div>
                                    <span className="text-[10px] opacity-75">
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
                                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 dark:border-slate-800/60 dark:bg-slate-800/40">
                                    <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                                        <Calendar className="size-3 text-[#01B5E5]" />
                                        Restock By
                                    </span>
                                    <div className="mt-0.5 text-xs font-extrabold text-[#01B5E5] sm:text-sm">
                                        {item.recommended_restock_date
                                            ? formatDate(
                                                  item.recommended_restock_date,
                                              )
                                            : 'As needed'}
                                    </div>
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                        {item.suggested_restock_quantity
                                            ? `Order +${item.suggested_restock_quantity} ${item.unit}`
                                            : 'Stock is healthy'}
                                    </span>
                                </div>
                            </div>

                            {/* AI Recommendation Bubble */}
                            {item.recommendation && (
                                <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-slate-50/90 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                                    <Sparkles className="mt-0.5 size-3 shrink-0 text-[#01B5E5]" />
                                    <span>{item.recommendation}</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </BaseModal>
    );
}
