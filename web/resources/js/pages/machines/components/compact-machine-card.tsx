import { memo } from 'react';
import {
    CheckCircle2,
    Clock,
    MoreVertical,
    Pencil,
    Play,
    RotateCcw,
    User,
    Waves,
    Wind,
    Wrench,
    Zap,
} from 'lucide-react';
import { useMachineTimer } from '@/hooks/use-machine-timer';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { MachineItem } from '../index';

interface CompactMachineCardProps {
    machine: MachineItem;
    onStart: (machine: MachineItem) => void;
    onComplete: (machineId: number) => void;
    onClear: (machineId: number) => void;
    onEdit: (machine: MachineItem) => void;
    onUpdateStatus: (machine: MachineItem) => void;
    onCycleFinished?: (machineId: number) => void;
}

function CompactMachineCard({
    machine,
    onStart,
    onComplete,
    onClear,
    onEdit,
    onUpdateStatus,
    onCycleFinished,
}: CompactMachineCardProps) {
    const isActivelyRunning = machine.status === 'running';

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

    const isRunning = effectiveStatus === 'running';
    const isReserved = effectiveStatus === 'reserved';
    const isCompleted = effectiveStatus === 'completed';
    const isAvailable = effectiveStatus === 'available';
    const isMaintenance = effectiveStatus === 'maintenance';
    const isOutOfOrder = effectiveStatus === 'out_of_order';

    return (
        <div
            className={`flex h-full flex-col justify-between rounded-3xl border p-5 shadow-xs transition-all hover:shadow-md ${
                isRunning
                    ? 'border-sky-200 bg-white ring-2 ring-sky-400/20 dark:border-sky-900/50 dark:bg-slate-900'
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
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-[#01B5E5] px-2.5 text-xs font-black whitespace-nowrap text-white shadow-xs">
                            {machine.code}
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h3 className="truncate font-extrabold text-slate-900 dark:text-white">
                                    {machine.name}
                                </h3>
                                <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {machine.capacity_formatted}
                                </span>
                            </div>
                            <p className="truncate text-[11px] text-slate-400">
                                {machine.model_number ||
                                    'Cleanqo Commercial Combo Pro'}
                            </p>
                        </div>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 shrink-0 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            >
                                <MoreVertical className="size-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            className="rounded-2xl"
                        >
                            <DropdownMenuLabel className="text-xs">
                                Machine Controls
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={() => onEdit(machine)}
                                className="rounded-xl text-xs"
                            >
                                <Pencil className="mr-2 size-3.5 text-slate-500" />
                                Edit Specifications
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => onUpdateStatus(machine)}
                                className="rounded-xl text-xs"
                            >
                                <Wrench className="mr-2 size-3.5 text-slate-500" />
                                Change Operational Status
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Status Badge */}
                <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800/60">
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide whitespace-nowrap uppercase ${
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

                    <span className="text-[11px] font-medium whitespace-nowrap text-slate-400">
                        {machine.total_cycles_count} cycles
                    </span>
                </div>

                {/* Active or Completed Cycle Progress Card (Consistent 88px height across all states) */}
                {machine.current_cycle ? (
                    <div className="mt-4 flex h-[88px] flex-col justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                                {machine.current_cycle.mode === 'wash' && (
                                    <Waves className="size-3.5 text-sky-500" />
                                )}
                                {machine.current_cycle.mode === 'dry' && (
                                    <Wind className="size-3.5 text-sky-500" />
                                )}
                                {machine.current_cycle.mode ===
                                    'wash_and_dry' && (
                                    <Zap className="size-3.5 text-sky-500" />
                                )}
                                {machine.current_cycle.mode_label}
                            </span>
                            <span
                                suppressHydrationWarning
                                className={`text-xs font-extrabold ${
                                    isCompleted
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-[#01B5E5]'
                                }`}
                            >
                                {isCompleted ? 'Finished' : timer.displayLabel}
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
                                        : 'bg-gradient-to-r from-sky-400 to-[#01B5E5]'
                                }`}
                            />
                        </div>

                        {/* Customer and Order metadata */}
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <div className="flex items-center gap-1.5 truncate">
                                <User className="size-3 text-slate-400" />
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    {machine.current_cycle.customer_name ||
                                        'Walk-in Customer'}
                                </span>
                            </div>
                            <span className="font-mono text-[10px] font-bold text-slate-400">
                                {machine.current_cycle.order_reference ||
                                    'In-store'}
                            </span>
                        </div>
                    </div>
                ) : isReserved ? (
                    <div className="mt-4 flex h-[88px] flex-col justify-between rounded-2xl border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900/40 dark:bg-blue-950/30">
                        <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1.5 font-bold text-blue-700 dark:text-blue-300">
                                <Clock className="size-3.5 text-blue-500" />
                                Reserved Bay
                            </span>
                            <span className="font-extrabold text-blue-600 dark:text-blue-400">
                                Ready to Start
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <div className="flex items-center gap-1.5 truncate">
                                <User className="size-3 text-blue-500" />
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                    {machine.current_customer_name ||
                                        'Booked Customer'}
                                </span>
                            </div>
                            <span className="font-mono text-[10px] font-bold text-blue-600 dark:text-blue-400">
                                {machine.current_order_reference || 'Booking'}
                            </span>
                        </div>
                    </div>
                ) : isAvailable ? (
                    <div className="mt-4 flex h-[88px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-3 text-center text-xs dark:border-slate-800 dark:bg-slate-800/30">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            Sanitized & Standby
                        </span>
                        <span className="mt-0.5 text-[11px] text-slate-400">
                            Ready for new customer laundry load
                        </span>
                    </div>
                ) : (
                    <div className="mt-4 flex h-[88px] flex-col justify-center rounded-2xl border border-dashed border-purple-200 bg-purple-50/30 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/30">
                        <span className="font-bold text-purple-700 dark:text-purple-300">
                            {isMaintenance
                                ? 'Under Routine Maintenance'
                                : 'Equipment Issue Log'}
                        </span>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                            {machine.notes ||
                                'Service technician inspection required.'}
                        </p>
                    </div>
                )}
            </div>

            {/* Bottom Action Buttons */}
            <div className="mt-5 border-t border-slate-100 pt-2 dark:border-slate-800/80">
                {isAvailable && (
                    <Button
                        onClick={() => onStart(machine)}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-[#01B5E5] text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md"
                    >
                        <Play className="size-3.5 fill-current" />
                        <span>Start New Cycle</span>
                    </Button>
                )}

                {isReserved && (
                    <Button
                        onClick={() => onStart(machine)}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-xs font-bold text-white shadow-sm shadow-emerald-500/20 transition-all hover:bg-emerald-500 hover:shadow-md"
                    >
                        <Play className="size-3.5 fill-current" />
                        <span>Load & Start Cycle</span>
                    </Button>
                )}

                {isRunning && (
                    <Button
                        onClick={() => onComplete(machine.id)}
                        variant="outline"
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl border-sky-300 bg-sky-50/50 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                    >
                        <CheckCircle2 className="size-4" />
                        <span>Mark Completed</span>
                    </Button>
                )}

                {isCompleted && (
                    <Button
                        onClick={() => onClear(machine.id)}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 text-xs font-bold text-white shadow-sm shadow-amber-500/20 transition-all hover:bg-amber-600 hover:shadow-md"
                    >
                        <RotateCcw className="size-4" />
                        <span>Unload Laundry</span>
                    </Button>
                )}

                {(isMaintenance || isOutOfOrder) && (
                    <Button
                        onClick={() => onUpdateStatus(machine)}
                        variant="outline"
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300"
                    >
                        <Wrench className="size-4" />
                        <span>Change Status</span>
                    </Button>
                )}
            </div>
        </div>
    );
}

export default memo(CompactMachineCard);
