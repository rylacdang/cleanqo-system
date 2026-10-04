import { useOperation } from '@/hooks/use-operation';
import { memo } from 'react';
import {
    AlertCircle,
    Clock,
    Pause,
    Pencil,
    Sparkles,
    Waves,
    Wind,
    Wrench,
} from 'lucide-react';
import { useMachineTimer } from '@/hooks/use-machine-timer';
import { Button } from '@/components/ui/button';
import type { MachineItem } from '../index';

interface AnimatedMachineUnitProps {
    machine: MachineItem;
    onEdit: (machine: MachineItem) => void;
    onCycleFinished?: (machineId: number) => void;
}

function AnimatedMachineUnit({
    machine,
    onEdit,
    onCycleFinished,
}: AnimatedMachineUnitProps) {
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

    // If the timer reaches 0, treat it as completed in the UI immediately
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
    const isWasher = machine.type === 'washer';
    const isWash = isRunning && isWasher;
    const isDry = isRunning && isDryer;

    return (
        <div
            className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border bg-white p-2.5 shadow-xs transition-all duration-300 hover:shadow-lg sm:rounded-3xl sm:p-4 dark:bg-slate-900 ${
                isRunning
                    ? isDryer
                        ? 'border-amber-300/80 ring-2 ring-amber-400/20 dark:border-amber-800'
                        : 'border-sky-300/80 ring-2 ring-sky-400/20 dark:border-sky-800'
                    : isReserved
                      ? 'border-blue-300/80 ring-2 ring-blue-400/20 dark:border-blue-800'
                      : isCompleted
                        ? 'border-amber-300/80 ring-2 ring-amber-400/20 dark:border-amber-800'
                        : isMaintenance
                          ? 'border-purple-300/80 ring-2 ring-purple-400/20 dark:border-purple-800'
                          : isOutOfOrder
                            ? 'border-rose-300/80 ring-2 ring-rose-400/20 dark:border-rose-800'
                            : 'border-slate-100 hover:border-slate-200 dark:border-slate-800'
            }`}
        >
            {/* Top Bar: Code, Stack Bay & Position, Capacity & Action Menu */}
            <div>
                <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                        <span
                            className={`flex h-6 shrink-0 items-center justify-center rounded-lg px-1.5 text-[10px] font-black tracking-wide whitespace-nowrap text-white shadow-xs sm:h-7 sm:rounded-xl sm:px-2.5 sm:text-[11px] ${
                                isDryer
                                    ? 'bg-gradient-to-br from-amber-400 to-orange-500'
                                    : 'bg-gradient-to-br from-sky-400 to-[#01B5E5]'
                            }`}
                        >
                            {machine.code}
                        </span>
                        <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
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
                            <span className="shrink-0 rounded-md bg-slate-100 px-1 py-0.5 text-[8.5px] font-extrabold whitespace-nowrap text-slate-600 sm:text-[9px] dark:bg-slate-800 dark:text-slate-300">
                                {machine.capacity_formatted}
                            </span>
                        </div>
                    </div>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(machine)}
                        title="Edit Specifications"
                        className="size-6 shrink-0 rounded-lg text-slate-400 hover:text-slate-600 sm:size-7 dark:hover:text-slate-200"
                    >
                        <Pencil className="size-3 sm:size-3.5" />
                    </Button>
                </div>

                {/* Status Strip */}
                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 sm:mt-2.5 sm:pt-2 dark:border-slate-800/60">
                    <span className="text-[9px] font-bold tracking-wider text-slate-400 uppercase sm:text-[10px]">
                        STATUS
                    </span>
                    <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wide whitespace-nowrap uppercase sm:px-2.5 sm:text-[10px] ${
                            isRunning
                                ? 'border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400'
                                : isReserved
                                  ? 'border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                  : isPaused || isCompleted
                                    ? 'border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                    : isAvailable
                                      ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                      : isMaintenance
                                        ? 'border border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400'
                                        : 'border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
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
                </div>
            </div>

            {/* 3D Animated Washing Machine Body (GPU-Accelerated) */}
            <div className="relative my-2 flex flex-col items-center justify-center sm:my-3">
                {/* Physical Machine Housing SVG & Layers */}
                <div className="dark:to-slate-850 relative flex h-[195px] w-[148px] flex-col justify-between rounded-2xl border-2 border-slate-200/90 bg-gradient-to-b from-slate-50 to-slate-100 p-2 shadow-inner select-none sm:h-[242px] sm:w-[196px] sm:rounded-3xl sm:p-2.5 dark:border-slate-700 dark:from-slate-800">
                    {/* Top Control Panel */}
                    <div className="dark:border-slate-750 dark:from-slate-850 dark:to-slate-850 relative flex h-9 w-full items-center justify-between rounded-xl border border-slate-200/70 bg-gradient-to-r from-slate-100 via-slate-50 to-slate-200 px-1.5 shadow-xs sm:h-11 sm:rounded-2xl sm:px-2.5 dark:via-slate-800">
                        {/* Detergent Tray / Lint Filter Handle */}
                        {isDryer ? (
                            <div
                                title="Dryer Lint Trap"
                                className="flex h-5 w-7 flex-col justify-center rounded-md border border-amber-300/80 bg-amber-100/60 px-0.5 sm:h-6 sm:w-9 sm:rounded-lg sm:px-1 dark:border-amber-700/80 dark:bg-amber-950/40"
                            >
                                <div className="h-0.5 w-full rounded-full bg-amber-400 sm:h-1 dark:bg-amber-600" />
                                <span className="mt-0.5 text-[4.5px] font-extrabold text-amber-700 uppercase sm:text-[5.5px] dark:text-amber-300">
                                    LINT
                                </span>
                            </div>
                        ) : (
                            <div
                                title="Detergent Tray"
                                className="dark:bg-slate-750 flex h-5 w-7 flex-col justify-center rounded-md border border-slate-300/80 bg-slate-200/60 px-0.5 sm:h-6 sm:w-9 sm:rounded-lg sm:px-1 dark:border-slate-700"
                            >
                                <div className="dark:bg-slate-650 h-0.5 w-full rounded-full bg-slate-300 sm:h-1" />
                                <span className="mt-0.5 text-[4.5px] font-extrabold text-slate-400 uppercase sm:text-[5.5px]">
                                    TRAY
                                </span>
                            </div>
                        )}

                        {/* Rotary Knob */}
                        <div className="relative flex size-5 items-center justify-center rounded-full border border-slate-300 bg-gradient-to-tr from-slate-300 to-white shadow-xs sm:size-6 dark:border-slate-600 dark:from-slate-700 dark:to-slate-600">
                            <div className="size-3 rounded-full border border-slate-400/50 bg-slate-100 sm:size-3.5 dark:border-slate-500 dark:bg-slate-800" />
                            <div
                                className={`absolute top-0.5 size-1 rounded-full ${
                                    isRunning
                                        ? isDryer
                                            ? 'bg-amber-500'
                                            : 'bg-[#01B5E5]'
                                        : 'bg-slate-400'
                                }`}
                            />
                        </div>

                        {/* Digital LED Screen with Live Countdown */}
                        <div className="flex h-6 min-w-[56px] flex-col items-center justify-center rounded-lg border border-sky-950/40 bg-slate-900 px-1 shadow-inner sm:h-7 sm:min-w-[70px] sm:rounded-xl sm:px-1.5">
                            <span
                                suppressHydrationWarning
                                className={`font-mono text-[8px] leading-none font-black tracking-widest sm:text-[9.5px] ${
                                    isDryer
                                        ? 'text-amber-400'
                                        : 'text-[#01B5E5]'
                                }`}
                            >
                                {isRunning || isPaused
                                    ? timer.formattedTime
                                    : isCompleted
                                      ? 'DONE'
                                      : isMaintenance
                                        ? 'MAINT'
                                        : isOutOfOrder
                                          ? 'ERR'
                                          : 'READY'}
                            </span>
                            <span className="mt-0.5 max-w-full truncate text-[4.5px] leading-none font-bold tracking-wider whitespace-nowrap text-slate-400 uppercase sm:text-[5.5px]">
                                {isRunning
                                    ? machine.current_cycle?.mode_label ||
                                      (isDryer ? 'DRYING' : 'WASHING')
                                    : isPaused
                                      ? 'PAUSED'
                                      : isAvailable
                                        ? 'STANDBY'
                                        : isCompleted
                                          ? 'UNLOAD'
                                          : 'OFFLINE'}
                            </span>
                        </div>
                    </div>

                    {/* Circular Drum & Glass Porthole Window */}
                    <div className="bg-slate-850 dark:border-slate-650 relative mx-auto my-1 flex size-24 items-center justify-center rounded-full border-3 border-slate-300 p-1 shadow-md sm:size-32 sm:border-4 sm:p-1.5 dark:bg-slate-950">
                        {/* Chrome Outer Ring Bezel */}
                        <div className="relative flex size-full items-center justify-center overflow-hidden rounded-full border-2 border-slate-400/80 bg-slate-900">
                            {/* Inner Stainless Steel Drum Texture */}
                            <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:8px_8px] opacity-40" />

                            {/* Warm Heat Glow for Dry Mode (GPU CSS) */}
                            {isDry && (
                                <div className="animate-washer-thermal absolute inset-0 rounded-full bg-radial from-amber-500/50 via-orange-600/30 to-transparent" />
                            )}

                            {/* Water Fluid & Waves for Wash Mode (GPU CSS) */}
                            {isWash && (
                                <div className="animate-washer-wave absolute inset-x-0 -bottom-2 h-14 rounded-b-full bg-gradient-to-t from-sky-500/70 via-sky-400/50 to-transparent opacity-80" />
                            )}

                            {/* Rotating Drum / Tumbling Clothes Animation (GPU CSS) */}
                            {isRunning && (
                                <div
                                    className={`relative flex size-14 items-center justify-center sm:size-20 ${
                                        isDry
                                            ? 'animate-washer-dry'
                                            : 'animate-washer-wash'
                                    }`}
                                >
                                    {/* Swirling Laundry Garments */}
                                    <div className="absolute -top-1 left-1.5 size-3.5 rounded-md bg-gradient-to-br from-cyan-400 to-blue-600 opacity-90 shadow-xs sm:left-2 sm:size-5" />
                                    <div className="absolute top-2 right-1 size-3 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 opacity-90 shadow-xs sm:top-3 sm:right-1.5 sm:size-4" />
                                    <div className="absolute -bottom-1 left-2.5 size-4.5 rounded-lg bg-gradient-to-br from-purple-400 to-indigo-600 opacity-90 shadow-xs sm:left-4 sm:size-6" />
                                    <div className="absolute bottom-2 -left-1 size-3 rounded-full bg-white opacity-85 shadow-xs sm:bottom-3 sm:size-4" />

                                    {/* Central Drum Spinner Fin */}
                                    <div className="size-2.5 rounded-full border border-white/40 bg-slate-300/40 backdrop-blur-xs sm:size-3.5" />
                                </div>
                            )}

                            {/* Floating Soap Bubbles Animation for Wash (GPU CSS) */}
                            {isWash && (
                                <>
                                    <div className="animate-washer-bubble-1 absolute bottom-5 left-5 size-2.5 rounded-full border border-white/80 bg-white/40 backdrop-blur-xs" />
                                    <div className="animate-washer-bubble-2 absolute right-6 bottom-4 size-3 rounded-full border border-white/80 bg-white/40 backdrop-blur-xs" />
                                    <div className="animate-washer-bubble-3 absolute bottom-3 left-9 size-2 rounded-full border border-white/80 bg-white/40 backdrop-blur-xs" />
                                </>
                            )}

                            {/* Completed State: Clean settled laundry + sparkles (GPU CSS) */}
                            {isCompleted && (
                                <div className="relative flex size-full items-center justify-center">
                                    <div className="absolute -bottom-1 flex items-center justify-center gap-1">
                                        <div className="size-5 rounded-md bg-gradient-to-br from-cyan-400 to-blue-500 opacity-90" />
                                        <div className="size-6 rounded-lg bg-gradient-to-br from-purple-400 to-indigo-500 opacity-90" />
                                        <div className="size-4 rounded-full bg-white opacity-85" />
                                    </div>
                                    <div className="animate-washer-sparkle absolute top-3 right-3 text-amber-300">
                                        <Sparkles className="size-4" />
                                    </div>
                                    <div className="animate-washer-sparkle absolute bottom-6 left-3 text-emerald-300">
                                        <Sparkles className="size-3.5" />
                                    </div>
                                </div>
                            )}

                            {/* Available Idle State: Gleaming clean drum */}
                            {isAvailable && (
                                <div className="flex flex-col items-center justify-center opacity-60">
                                    <div className="size-7 rounded-full border-2 border-dashed border-slate-500/50" />
                                    <span className="mt-1 text-[6.5px] font-bold text-slate-400">
                                        READY
                                    </span>
                                </div>
                            )}

                            {isPaused && (
                                <div className="flex flex-col items-center justify-center">
                                    <Pause className="size-6 text-amber-400" />
                                    <span className="mt-1 text-[7px] font-black tracking-wider text-amber-400 uppercase">
                                        PAUSED
                                    </span>
                                </div>
                            )}

                            {/* Reserved State */}
                            {isReserved && (
                                <div className="flex flex-col items-center justify-center opacity-90">
                                    <Clock className="size-6 text-blue-500" />
                                    <span className="mt-1 text-[7px] font-black tracking-wider text-blue-600 uppercase dark:text-blue-400">
                                        RESERVED
                                    </span>
                                </div>
                            )}

                            {/* Maintenance / Fault Overlay */}
                            {(isMaintenance || isOutOfOrder) && (
                                <div className="backdrop-blur-2xs absolute inset-0 flex flex-col items-center justify-center bg-slate-950/70 p-2 text-center">
                                    {isMaintenance ? (
                                        <Wrench className="size-6 animate-bounce text-purple-400" />
                                    ) : (
                                        <AlertCircle className="size-6 animate-pulse text-rose-500" />
                                    )}
                                    <span className="mt-1 text-[7px] font-black tracking-wider text-white uppercase">
                                        {isMaintenance
                                            ? 'Under Service'
                                            : 'Out of Order'}
                                    </span>
                                </div>
                            )}

                            {/* Glass Door Diagonal Reflection Highlight */}
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/20" />

                            {/* Chrome Door Handle */}
                            <div className="absolute top-1/2 right-1 size-2.5 -translate-y-1/2 rounded-full border border-slate-400 bg-slate-200 shadow-xs dark:border-slate-600 dark:bg-slate-700" />
                        </div>
                    </div>

                    {/* Bottom Base / Service Filter Hatch */}
                    <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-1 text-[7.5px] font-extrabold text-slate-400">
                            <span>CleanQo</span>
                            <span className="size-1 rounded-full bg-slate-400" />
                            <span>{isDryer ? 'Dryer' : 'Washer'}</span>
                            <span className="size-1 rounded-full bg-slate-400" />
                            <span>{machine.capacity_formatted}</span>
                        </div>
                        {/* Round Filter Hatch */}
                        <div
                            className={`size-3 rounded-full border shadow-inner ${
                                isDryer
                                    ? 'border-amber-300 bg-amber-100 dark:border-amber-700 dark:bg-amber-900/40'
                                    : 'dark:bg-slate-750 border-slate-300 bg-slate-200 dark:border-slate-700'
                            }`}
                        />
                    </div>
                </div>

                {/* Rubber Vibration Feet */}
                <div className="flex w-[124px] items-center justify-between px-2 sm:w-40 sm:px-3">
                    <div className="h-1.5 w-2.5 rounded-b-md bg-slate-700 sm:w-3 dark:bg-slate-900" />
                    <div className="h-1.5 w-2.5 rounded-b-md bg-slate-700 sm:w-3 dark:bg-slate-900" />
                </div>
            </div>

            {/* Cycle Meta & Live Progress Bar */}
            <div className="space-y-1.5 sm:space-y-2">
                {machine.current_cycle ? (
                    <div className="flex min-h-[66px] flex-col justify-between rounded-xl bg-slate-50/80 p-2 sm:h-[72px] sm:rounded-2xl sm:p-2.5 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between text-[11px] sm:text-xs">
                            <span className="inline-flex min-w-0 items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                                {isDryer ? (
                                    <Wind className="size-3 shrink-0 text-amber-500" />
                                ) : (
                                    <Waves className="size-3 shrink-0 text-sky-500" />
                                )}
                                <span className="truncate text-[10px] sm:text-xs">
                                    {machine.current_cycle.mode_label ||
                                        (isDryer
                                            ? 'Commercial Dry'
                                            : 'Commercial Wash')}
                                </span>
                            </span>
                            <span
                                suppressHydrationWarning
                                className={`shrink-0 text-[10px] font-extrabold whitespace-nowrap sm:text-xs ${
                                    isCompleted
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : isDryer
                                          ? 'text-amber-500'
                                          : 'text-[#01B5E5]'
                                }`}
                            >
                                {isPaused
                                    ? `${timer.formattedTime} left`
                                    : isCompleted
                                      ? 'Finished'
                                      : timer.displayLabel}
                            </span>
                        </div>

                        {/* Animated Live Progress bar with smooth CSS transition */}
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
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

                        {/* Customer / Order Details */}
                        <div className="flex items-center justify-between text-[9.5px] text-slate-500 sm:text-[10px]">
                            <span className="max-w-[70px] truncate font-semibold text-slate-700 sm:max-w-none dark:text-slate-300">
                                {machine.current_cycle.customer_name ||
                                    'Walk-in'}
                            </span>
                            <span className="shrink-0 font-mono text-[8.5px] font-bold whitespace-nowrap text-slate-400 sm:text-[9px]">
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
                    <div className="flex min-h-[66px] flex-col justify-between rounded-xl border border-blue-200/80 bg-blue-50/50 p-2 sm:h-[72px] sm:rounded-2xl sm:p-2.5 dark:border-blue-900/40 dark:bg-blue-950/30">
                        <div className="flex items-center justify-between text-[11px] sm:text-xs">
                            <span className="inline-flex items-center gap-1 font-bold whitespace-nowrap text-blue-700 dark:text-blue-300">
                                <Clock className="size-3 shrink-0 text-blue-500" />
                                <span className="sm:hidden">Reserved</span>
                                <span className="hidden sm:inline">
                                    Reserved Bay
                                </span>
                            </span>
                            <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[9px] font-extrabold whitespace-nowrap text-blue-600 sm:text-[10px] dark:bg-blue-900/50 dark:text-blue-300">
                                Ready
                            </span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-blue-200/60 dark:bg-blue-800/40" />
                        <div className="flex items-center justify-between text-[9.5px] text-slate-500 sm:text-[10px]">
                            <span className="max-w-[70px] truncate font-bold text-slate-800 sm:max-w-none dark:text-slate-200">
                                {machine.current_customer_name || 'Booked'}
                            </span>
                            <span className="shrink-0 font-mono text-[8.5px] font-bold whitespace-nowrap text-blue-600 sm:text-[9px] dark:text-blue-400">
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
                    <div className="flex min-h-[66px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 p-2 text-center sm:h-[72px] sm:rounded-2xl dark:border-slate-800 dark:bg-slate-800/30">
                        <span className="text-[10.5px] font-bold whitespace-nowrap text-emerald-600 sm:text-[11px] dark:text-emerald-400">
                            Sanitized & Standby
                        </span>
                        <span className="text-[9.5px] whitespace-nowrap text-slate-400 sm:text-[10px]">
                            Ready for next load
                        </span>
                    </div>
                ) : (
                    <div className="flex min-h-[66px] flex-col justify-center rounded-xl border border-dashed border-purple-200 bg-purple-50/30 p-2 text-center sm:h-[72px] sm:rounded-2xl dark:border-slate-800 dark:bg-slate-800/30">
                        <span className="text-[10.5px] font-bold whitespace-nowrap text-purple-600 sm:text-[11px] dark:text-purple-400">
                            {isMaintenance
                                ? 'Under Maintenance'
                                : 'Out of Order'}
                        </span>
                        <span className="truncate text-[9.5px] text-slate-500 sm:text-[10px] dark:text-slate-400">
                            {machine.notes || 'Service scheduled'}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}

export default memo(AnimatedMachineUnit);
