import { useOperation } from '@/hooks/use-operation';
import { memo } from 'react';
import { Clock, Pencil, User, Waves, Wind } from 'lucide-react';
import { useMachineTimer } from '@/hooks/use-machine-timer';
import { Button } from '@/components/ui/button';
import type { MachineItem } from '../index';

interface CompactMachineCardProps {
    machine: MachineItem;
    onEdit: (machine: MachineItem) => void;
    onCycleFinished?: (machineId: number) => void;
}

function CompactMachineCard({
    machine,
    onEdit,
    onCycleFinished,
}: CompactMachineCardProps) {
    const operation = useOperation();
    const isPaused = machine.status === 'paused';
    const isActivelyRunning =
        machine.status === 'running' && operation?.is_open === true;

    const timer = useMachineTimer(
        machine.current_cycle?.started_at,
        machine.current_cycle?.ends_at,
        machine.current_cycle?.duration_minutes,
        isActivelyRunning,
        machine.current_cycle?.remaining_seconds,
        machine.current_cycle?.progress_percentage,
        () => onCycleFinished?.(machine.id),
    );

    const effectiveStatus =
        machine.status === 'running' && timer.isFinished
            ? 'completed'
            : machine.status;

    const isRunning =
        effectiveStatus === 'running' && operation?.is_open === true;
    const isReserved = effectiveStatus === 'reserved';
    const isCompleted = effectiveStatus === 'completed';
    const isAvailable = effectiveStatus === 'available';
    const isMaintenance = effectiveStatus === 'maintenance';
    const isOutOfOrder = effectiveStatus === 'out_of_order';

    const isDryer = machine.type === 'dryer';

    return (
        <div
            className={`flex h-full flex-col justify-between rounded-2xl border p-3 shadow-xs transition-all hover:shadow-md sm:rounded-3xl sm:p-5 ${
                isRunning
                    ? isDryer
                        ? 'border-amber-200 bg-white ring-2 ring-amber-400/20 dark:border-amber-900/50 dark:bg-slate-900'
                        : 'border-sky-200 bg-white ring-2 ring-sky-400/20 dark:border-sky-900/50 dark:bg-slate-900'
                    : isReserved
                      ? 'border-blue-200 bg-white ring-2 ring-blue-400/20 dark:border-blue-900/50 dark:bg-slate-900'
                      : isCompleted
                        ? 'border-amber-200 bg-white ring-2 ring-amber-400/20 dark:border-amber-900/50 dark:bg-slate-900'
                        : isMaintenance
                          ? 'border-purple-200 bg-white ring-2 ring-purple-400/20 dark:border-purple-900/50 dark:bg-slate-900'
                          : isOutOfOrder
                            ? 'border-rose-200 bg-white ring-2 ring-rose-400/20 dark:border-rose-900/50 dark:bg-slate-900'
                            : 'border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
        >
            {/* Top Header Info */}
            <div>
                <div className="flex items-start justify-between gap-1.5 sm:gap-3">
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                        <div
                            className={`flex h-6.5 shrink-0 items-center justify-center rounded-lg px-1.5 text-[10px] font-black whitespace-nowrap text-white shadow-xs sm:h-8 sm:rounded-xl sm:px-2.5 sm:text-xs ${
                                isDryer
                                    ? 'bg-gradient-to-br from-amber-400 to-orange-500'
                                    : 'bg-gradient-to-br from-sky-400 to-[#01B5E5]'
                            }`}
                        >
                            {machine.code}
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                                <span
                                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[8.5px] font-black tracking-wide uppercase sm:text-[9px] ${
                                        isDryer
                                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                            : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                                    }`}
                                >
                                    {isDryer ? 'Dryer' : 'Washer'}
                                </span>
                                {machine.stack_bay ? (
                                    <span className="shrink-0 rounded-md bg-slate-100 px-1 py-0.5 text-[8.5px] font-extrabold text-slate-500 sm:text-[9px] dark:bg-slate-800 dark:text-slate-300">
                                        Bay {machine.stack_bay}
                                    </span>
                                ) : null}
                                <span className="shrink-0 rounded-md bg-slate-100 px-1 py-0.5 text-[8.5px] font-bold whitespace-nowrap text-slate-600 sm:px-1.5 sm:text-[10px] dark:bg-slate-800 dark:text-slate-300">
                                    {machine.capacity_formatted}
                                </span>
                            </div>
                            <p className="hidden truncate text-[11px] text-slate-400 sm:block">
                                {machine.model_number ||
                                    (isDryer
                                        ? 'CleanQo Commercial Dryer'
                                        : 'CleanQo Commercial Washer')}
                            </p>
                        </div>
                    </div>

                    <Button
                        variant="ghost"
                        size="icon"
                        disabled={!operation?.is_open}
                        onClick={() => onEdit(machine)}
                        title="Edit Specifications"
                        className="size-6.5 shrink-0 rounded-lg text-slate-400 hover:text-slate-600 sm:size-8 sm:rounded-xl dark:hover:text-slate-200"
                    >
                        <Pencil className="size-3 sm:size-4" />
                    </Button>
                </div>

                {isPaused && (
                    <p className="my-2 text-sm font-semibold text-orange-600">
                        Paused · {timer.formattedTime} remaining ·{' '}
                        {timer.progressPercentage}%
                    </p>
                )}
                {/* Status Badge */}
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 sm:mt-3.5 sm:pt-2.5 dark:border-slate-800/60">
                    <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold tracking-wide whitespace-nowrap uppercase sm:gap-1.5 sm:px-2.5 sm:text-[11px] ${
                            isRunning
                                ? 'border border-sky-500/20 bg-sky-500/10 text-sky-600'
                                : isReserved
                                  ? 'border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                  : isCompleted
                                    ? 'border border-amber-500/20 bg-amber-500/10 text-amber-600'
                                    : isAvailable
                                      ? 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-600'
                                      : isMaintenance
                                        ? 'border border-purple-500/20 bg-purple-500/10 text-purple-600'
                                        : 'border border-rose-500/20 bg-rose-500/10 text-rose-600'
                        }`}
                    >
                        {isRunning && (
                            <span className="size-1.5 animate-pulse rounded-full bg-sky-500" />
                        )}
                        {isReserved && (
                            <span className="size-1.5 rounded-full bg-blue-500" />
                        )}
                        {isCompleted
                            ? 'Completed'
                            : isPaused
                              ? 'Paused'
                              : isRunning
                                ? 'In Cycle'
                                : isReserved
                                  ? 'Reserved'
                                  : isAvailable
                                    ? 'Available'
                                    : isMaintenance
                                      ? 'Maintenance'
                                      : 'Out of Order'}
                    </span>

                    <span className="text-[9.5px] font-medium whitespace-nowrap text-slate-400 sm:text-[11px]">
                        {machine.total_cycles_count} cycles
                    </span>
                </div>

                {/* Active or Completed Cycle Progress Card (Consistent 88px height across all states) */}
                {machine.current_cycle ? (
                    <div className="mt-2.5 flex h-[78px] flex-col justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 sm:mt-4 sm:h-[88px] sm:rounded-2xl sm:p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-700 sm:gap-1.5 sm:text-xs dark:text-slate-200">
                                {isDryer ? (
                                    <Wind className="size-3 shrink-0 text-amber-500 sm:size-3.5" />
                                ) : (
                                    <Waves className="size-3 shrink-0 text-sky-500 sm:size-3.5" />
                                )}
                                <span className="max-w-[65px] truncate sm:max-w-none">
                                    {machine.current_cycle.mode_label ||
                                        (isDryer
                                            ? 'Commercial Dry'
                                            : 'Commercial Wash')}
                                </span>
                            </span>
                            <span
                                suppressHydrationWarning
                                className={`text-[10.5px] font-extrabold whitespace-nowrap sm:text-xs ${
                                    isCompleted
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : isDryer
                                          ? 'text-amber-500'
                                          : 'text-[#01B5E5]'
                                }`}
                            >
                                {isPaused
                                    ? 'Paused'
                                    : isCompleted
                                      ? 'Finished'
                                      : timer.displayLabel}
                            </span>
                        </div>

                        {/* Progress bar with smooth CSS transition */}
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                            <div
                                style={{
                                    width: isCompleted
                                        ? '100%'
                                        : `${timer.progressPercentage}%`,
                                }}
                                className={`h-full rounded-full transition-all duration-700 ease-linear ${
                                    isCompleted
                                        ? 'bg-amber-500'
                                        : isDryer
                                          ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                                          : 'bg-gradient-to-r from-sky-400 to-[#01B5E5]'
                                }`}
                            />
                        </div>

                        {/* Customer and Order metadata */}
                        <div className="flex items-center justify-between text-[10px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                            <div className="flex max-w-[70px] items-center gap-1.5 truncate sm:max-w-none">
                                <User className="size-3 shrink-0 text-slate-400" />
                                <span className="truncate font-semibold text-slate-700 dark:text-slate-300">
                                    {machine.current_cycle.customer_name ||
                                        'Walk-in'}
                                </span>
                            </div>
                            <span className="shrink-0 font-mono text-[8.5px] font-bold whitespace-nowrap text-slate-400 sm:text-[10px]">
                                {machine.current_cycle.order_reference ? (
                                    <>
                                        <span className="sm:hidden">
                                            #
                                            {machine.current_cycle.order_reference
                                                .split('-')
                                                .pop()}
                                        </span>
                                        <span className="hidden sm:inline">
                                            {
                                                machine.current_cycle
                                                    .order_reference
                                            }
                                        </span>
                                    </>
                                ) : (
                                    'In-store'
                                )}
                            </span>
                        </div>
                    </div>
                ) : isReserved ? (
                    <div className="mt-2.5 flex h-[78px] flex-col justify-between rounded-xl border border-blue-200 bg-blue-50/50 p-2.5 sm:mt-4 sm:h-[88px] sm:rounded-2xl sm:p-3 dark:border-blue-900/40 dark:bg-blue-950/30">
                        <div className="flex items-center justify-between text-[11px] sm:text-xs">
                            <span className="inline-flex items-center gap-1 font-bold whitespace-nowrap text-blue-700 sm:gap-1.5 dark:text-blue-300">
                                <Clock className="size-3 shrink-0 text-blue-500 sm:size-3.5" />
                                <span className="sm:hidden">Reserved</span>
                                <span className="hidden sm:inline">
                                    Reserved Bay
                                </span>
                            </span>
                            <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[9px] font-extrabold whitespace-nowrap text-blue-600 sm:text-xs dark:bg-blue-900/50 dark:text-blue-300">
                                Ready
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 sm:text-[11px]">
                            <div className="flex max-w-[70px] items-center gap-1.5 truncate sm:max-w-none">
                                <User className="size-3 shrink-0 text-blue-500" />
                                <span className="truncate font-bold text-slate-800 dark:text-slate-200">
                                    {machine.current_customer_name || 'Booked'}
                                </span>
                            </div>
                            <span className="shrink-0 font-mono text-[8.5px] font-bold whitespace-nowrap text-blue-600 sm:text-[10px] dark:text-blue-400">
                                {machine.current_order_reference ? (
                                    <>
                                        <span className="sm:hidden">
                                            #
                                            {machine.current_order_reference
                                                .split('-')
                                                .pop()}
                                        </span>
                                        <span className="hidden sm:inline">
                                            {machine.current_order_reference}
                                        </span>
                                    </>
                                ) : (
                                    'Booking'
                                )}
                            </span>
                        </div>
                    </div>
                ) : isAvailable ? (
                    <div className="mt-2.5 flex h-[78px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-2 text-center text-[10.5px] sm:mt-4 sm:h-[88px] sm:rounded-2xl sm:p-3 sm:text-xs dark:border-slate-800 dark:bg-slate-800/30">
                        <span className="font-bold whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                            Sanitized & Standby
                        </span>
                        <span className="mt-0.5 line-clamp-1 text-[9.5px] text-slate-400 sm:text-[11px]">
                            {machine.duration_minutes
                                ? `${machine.duration_minutes}m default • `
                                : ''}
                            Ready for laundry load
                        </span>
                    </div>
                ) : (
                    <div className="mt-2.5 flex h-[78px] flex-col justify-center rounded-xl border border-dashed border-purple-200 bg-purple-50/30 p-2 text-[10.5px] sm:mt-4 sm:h-[88px] sm:rounded-2xl sm:p-3 sm:text-xs dark:border-slate-800 dark:bg-slate-800/30">
                        <span className="font-bold whitespace-nowrap text-purple-700 dark:text-purple-300">
                            {isMaintenance
                                ? 'Under Maintenance'
                                : 'Equipment Issue'}
                        </span>
                        <p className="mt-0.5 line-clamp-1 text-[9.5px] text-slate-500 sm:line-clamp-2 sm:text-[11px] dark:text-slate-400">
                            {machine.notes ||
                                'Service technician inspection required.'}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default memo(CompactMachineCard);
