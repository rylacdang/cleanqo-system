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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Today's Bookings */}
            <div className="flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-4.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-[#01B5E5]">
                    <CalendarCheck className="size-5" />
                </div>
                <div>
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        Today's Bookings
                    </span>
                    <div className="text-lg font-black text-slate-900 dark:text-white">
                        {metrics.total_today}{' '}
                        <span className="text-xs font-semibold text-slate-400">
                            ({metrics.drop_off_count} Drop,{' '}
                            {metrics.self_service_count} Self)
                        </span>
                    </div>
                </div>
            </div>

            {/* Pending Queue */}
            <div className="flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-4.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
                    <AlertCircle className="size-5" />
                </div>
                <div>
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        Pending Queue
                    </span>
                    <div className="text-lg font-black text-amber-600 dark:text-amber-400">
                        {metrics.pending_queue}{' '}
                        <span className="text-xs font-semibold text-slate-400">
                            unassigned
                        </span>
                    </div>
                </div>
            </div>

            {/* Active In Progress */}
            <div className="flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-4.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-[#01B5E5]">
                    <Waves className="size-5" />
                </div>
                <div>
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        Washing & Drying
                    </span>
                    <div className="text-lg font-black text-[#01B5E5]">
                        {metrics.assigned_in_progress}{' '}
                        <span className="text-xs font-semibold text-slate-400">
                            in process
                        </span>
                    </div>
                </div>
            </div>

            {/* Ready for Pickup */}
            <div className="flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-4.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-500">
                    <Sparkles className="size-5" />
                </div>
                <div>
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        Ready for Pickup
                    </span>
                    <div className="text-lg font-black text-purple-600 dark:text-purple-400">
                        {metrics.ready_for_pickup}{' '}
                        <span className="text-xs font-semibold text-slate-400">
                            folded & packed
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
