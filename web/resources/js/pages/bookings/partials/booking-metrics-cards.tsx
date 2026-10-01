import { AlertCircle, CalendarCheck, Sparkles, Waves } from 'lucide-react';

interface BookingMetricsCardsProps {
    metrics: {
        total_today: number;
        pending_queue: number;
        assigned_in_progress: number;
        ready_for_pickup: number;
        completed_today: number;
        drop_off_count: number;
        self_service_count: number;
    };
}

export default function BookingMetricsCards({
    metrics,
}: BookingMetricsCardsProps) {
    return (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {/* Today's Bookings */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5] sm:size-11 sm:rounded-2xl">
                    <CalendarCheck className="size-4 sm:size-5" />
                </div>
                <div>
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                        Today's Bookings
                    </span>
                    <div className="text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
                        {metrics.total_today}
                    </div>
                    <p className="text-[10px] font-semibold text-slate-400">
                        {metrics.drop_off_count} Drop,{' '}
                        {metrics.self_service_count} Self
                    </p>
                </div>
            </div>

            {/* Pending Queue */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 sm:size-11 sm:rounded-2xl">
                    <AlertCircle className="size-4 sm:size-5" />
                </div>
                <div>
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                        Pending Queue
                    </span>
                    <div className="text-lg font-extrabold text-amber-600 sm:text-xl dark:text-amber-400">
                        {metrics.pending_queue}
                    </div>
                    <p className="text-[10px] font-semibold text-slate-400">
                        unassigned
                    </p>
                </div>
            </div>

            {/* Active In Progress */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5] sm:size-11 sm:rounded-2xl">
                    <Waves className="size-4 sm:size-5" />
                </div>
                <div>
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                        Washing & Drying
                    </span>
                    <div className="text-lg font-extrabold text-[#01B5E5] sm:text-xl">
                        {metrics.assigned_in_progress}
                    </div>
                    <p className="text-[10px] font-semibold text-slate-400">
                        in process
                    </p>
                </div>
            </div>

            {/* Ready for Pickup */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500 sm:size-11 sm:rounded-2xl">
                    <Sparkles className="size-4 sm:size-5" />
                </div>
                <div>
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                        Ready for Pickup
                    </span>
                    <div className="text-lg font-extrabold text-purple-600 sm:text-xl dark:text-purple-400">
                        {metrics.ready_for_pickup}
                    </div>
                    <p className="text-[10px] font-semibold text-slate-400">
                        folded & packed
                    </p>
                </div>
            </div>
        </div>
    );
}
