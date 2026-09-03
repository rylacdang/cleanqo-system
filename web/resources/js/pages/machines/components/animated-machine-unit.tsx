import { memo } from 'react';
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    MoreVertical,
    Pencil,
    Play,
    RotateCcw,
    Sparkles,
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

interface AnimatedMachineUnitProps {
    machine: MachineItem;
    onStart: (machine: MachineItem) => void;
    onComplete: (machineId: number) => void;
    onClear: (machineId: number) => void;
    onEdit: (machine: MachineItem) => void;
    onUpdateStatus: (machine: MachineItem) => void;
    onCycleFinished?: (machineId: number) => void;
}

function AnimatedMachineUnit({
    machine,
    onStart,
    onComplete,
    onClear,
    onEdit,
    onUpdateStatus,
    onCycleFinished,
}: AnimatedMachineUnitProps) {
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

    // If the timer reaches 0, treat it as completed in the UI immediately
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

    const cycleMode = machine.current_cycle?.mode;
    const isWash =
        isRunning && (cycleMode === 'wash' || cycleMode === 'wash_and_dry');
    const isDry =
        isRunning && (cycleMode === 'dry' || cycleMode === 'wash_and_dry');

    return (
        <div
            className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border bg-white p-4 shadow-xs transition-all duration-300 hover:shadow-lg dark:bg-slate-900 ${
                isRunning
                    ? 'border-sky-300/80 ring-2 ring-sky-400/20 dark:border-sky-800'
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
            {/* Top Bar: Code, Name, Capacity & Action Menu */}
            <div>
                <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-[#01B5E5] px-2.5 text-[11px] font-black tracking-wide whitespace-nowrap text-white shadow-xs">
                            {machine.code}
                        </span>
                        <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-xs font-extrabold text-slate-800 dark:text-slate-100">
                                {machine.name}
                            </span>
                            <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-extrabold whitespace-nowrap text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {machine.capacity_formatted}
                            </span>
                        </div>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 shrink-0 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            >
                                <MoreVertical className="size-3.5" />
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

                {/* Status Strip */}
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800/60">
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        STATUS
                    </span>
                    <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide whitespace-nowrap uppercase ${
                            isRunning
                                ? 'border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400'
                                : isReserved
                                  ? 'border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                  : isCompleted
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
            <div className="relative my-3 flex flex-col items-center justify-center">
                {/* Physical Machine Housing SVG & Layers */}
                <div className="dark:to-slate-850 relative flex h-[242px] w-[196px] flex-col justify-between rounded-3xl border-2 border-slate-200/90 bg-gradient-to-b from-slate-50 to-slate-100 p-2.5 shadow-inner select-none dark:border-slate-700 dark:from-slate-800">
                    {/* Top Control Panel */}
                    <div className="dark:border-slate-750 dark:from-slate-850 dark:to-slate-850 relative flex h-11 w-full items-center justify-between rounded-2xl border border-slate-200/70 bg-gradient-to-r from-slate-100 via-slate-50 to-slate-200 px-2.5 shadow-xs dark:via-slate-800">
                        {/* Detergent Tray Handle */}
                        <div className="dark:bg-slate-750 flex h-6 w-9 flex-col justify-center rounded-lg border border-slate-300/80 bg-slate-200/60 px-1 dark:border-slate-700">
                            <div className="dark:bg-slate-650 h-1 w-full rounded-full bg-slate-300" />
                            <span className="mt-0.5 text-[5.5px] font-extrabold text-slate-400 uppercase">
                                TRAY
                            </span>
                        </div>

                        {/* Rotary Knob */}
                        <div className="relative flex size-6 items-center justify-center rounded-full border border-slate-300 bg-gradient-to-tr from-slate-300 to-white shadow-xs dark:border-slate-600 dark:from-slate-700 dark:to-slate-600">
                            <div className="size-3.5 rounded-full border border-slate-400/50 bg-slate-100 dark:border-slate-500 dark:bg-slate-800" />
                            <div
                                className={`absolute top-0.5 size-1 rounded-full ${
                                    isRunning ? 'bg-[#01B5E5]' : 'bg-slate-400'
                                }`}
                            />
                        </div>

                        {/* Digital LED Screen with Live Countdown */}
                        <div className="flex h-6 w-16 flex-col items-center justify-center rounded-lg border border-sky-950/40 bg-slate-900 px-1 shadow-inner">
                            <span
                                suppressHydrationWarning
                                className="font-mono text-[9.5px] font-black tracking-widest text-[#01B5E5]"
                            >
                                {isRunning
                                    ? timer.formattedTime
                                    : isCompleted
                                      ? 'DONE'
                                      : isMaintenance
                                        ? 'MAINT'
                                        : isOutOfOrder
                                          ? 'ERR'
                                          : 'READY'}
                            </span>
                            <span className="text-[5px] font-bold tracking-wider text-slate-400 uppercase">
                                {isRunning
                                    ? machine.current_cycle?.mode_label ||
                                      'ACTIVE'
                                    : isAvailable
                                      ? 'STANDBY'
                                      : isCompleted
                                        ? 'UNLOAD'
                                        : 'OFFLINE'}
                            </span>
                        </div>
                    </div>

                    {/* Circular Drum & Glass Porthole Window */}
                    <div className="bg-slate-850 dark:border-slate-650 relative mx-auto my-1 flex size-32 items-center justify-center rounded-full border-4 border-slate-300 p-1.5 shadow-md dark:bg-slate-950">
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
                                    className={`relative flex size-20 items-center justify-center ${
                                        isDry
                                            ? 'animate-washer-dry'
                                            : 'animate-washer-wash'
                                    }`}
                                >
                                    {/* Swirling Laundry Garments */}
                                    <div className="absolute -top-1 left-2 size-5 rounded-md bg-gradient-to-br from-cyan-400 to-blue-600 opacity-90 shadow-xs" />
                                    <div className="absolute top-3 right-1.5 size-4 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 opacity-90 shadow-xs" />
                                    <div className="absolute -bottom-1 left-4 size-6 rounded-lg bg-gradient-to-br from-purple-400 to-indigo-600 opacity-90 shadow-xs" />
                                    <div className="absolute bottom-3 -left-1 size-4 rounded-full bg-white opacity-85 shadow-xs" />

                                    {/* Central Drum Spinner Fin */}
                                    <div className="size-3.5 rounded-full border border-white/40 bg-slate-300/40 backdrop-blur-xs" />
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
                            <span>Cleanqo</span>
                            <span className="size-1 rounded-full bg-slate-400" />
                            <span>8KG</span>
                        </div>
                        {/* Round Lint Filter Hatch */}
                        <div className="dark:bg-slate-750 size-3 rounded-full border border-slate-300 bg-slate-200 shadow-inner dark:border-slate-700" />
                    </div>
                </div>

                {/* Rubber Vibration Feet */}
                <div className="flex w-40 items-center justify-between px-3">
                    <div className="h-1.5 w-3 rounded-b-md bg-slate-700 dark:bg-slate-900" />
                    <div className="h-1.5 w-3 rounded-b-md bg-slate-700 dark:bg-slate-900" />
                </div>
            </div>

            {/* Cycle Meta & Live Progress Bar (Consistent 72px height across all machine states) */}
            <div className="space-y-2">
                {machine.current_cycle ? (
                    <div className="flex h-[72px] flex-col justify-between rounded-2xl bg-slate-50/80 p-2.5 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                                {machine.current_cycle.mode === 'wash' && (
                                    <Waves className="size-3 text-sky-500" />
                                )}
                                {machine.current_cycle.mode === 'dry' && (
                                    <Wind className="size-3 text-sky-500" />
                                )}
                                {machine.current_cycle.mode ===
                                    'wash_and_dry' && (
                                    <Zap className="size-3 text-sky-500" />
                                )}
                                {machine.current_cycle.mode_label}
                            </span>
                            <span
                                suppressHydrationWarning
                                className={`font-extrabold whitespace-nowrap ${
                                    isCompleted
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-[#01B5E5]'
                                }`}
                            >
                                {isCompleted ? 'Finished' : timer.displayLabel}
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
                                        : 'bg-gradient-to-r from-sky-400 to-[#01B5E5]'
                                }`}
                            />
                        </div>

                        {/* Customer / Order Details */}
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span className="truncate font-semibold text-slate-700 dark:text-slate-300">
                                {machine.current_cycle.customer_name ||
                                    'Walk-in Customer'}
                            </span>
                            <span className="font-mono text-[9px] font-bold whitespace-nowrap text-slate-400">
                                {machine.current_cycle.order_reference ||
                                    'In-store'}
                            </span>
                        </div>
                    </div>
                ) : isReserved ? (
                    <div className="flex h-[72px] flex-col justify-between rounded-2xl border border-blue-200/80 bg-blue-50/50 p-2.5 dark:border-blue-900/40 dark:bg-blue-950/30">
                        <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1 font-bold text-blue-700 dark:text-blue-300">
                                <Clock className="size-3 text-blue-500" />
                                Reserved Bay
                            </span>
                            <span className="font-extrabold text-blue-600 dark:text-blue-400">
                                Ready to Start
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span className="truncate font-bold text-slate-800 dark:text-slate-200">
                                {machine.current_customer_name ||
                                    'Booked Customer'}
                            </span>
                            <span className="font-mono text-[9px] font-bold text-blue-600 dark:text-blue-400">
                                {machine.current_order_reference || 'Booking'}
                            </span>
                        </div>
                    </div>
                ) : isAvailable ? (
                    <div className="flex h-[72px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 p-2 text-center dark:border-slate-800 dark:bg-slate-800/30">
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            Sanitized & Standby
                        </span>
                        <span className="text-[10px] text-slate-400">
                            Ready for next load
                        </span>
                    </div>
                ) : (
                    <div className="flex h-[72px] flex-col justify-center rounded-2xl border border-dashed border-purple-200 bg-purple-50/30 p-2 text-center dark:border-slate-800 dark:bg-slate-800/30">
                        <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400">
                            {isMaintenance
                                ? 'Under Maintenance'
                                : 'Out of Order'}
                        </span>
                        <span className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                            {machine.notes || 'Service technician scheduled'}
                        </span>
                    </div>
                )}

                {/* Card Bottom Direct Action Button */}
                <div className="pt-1">
                    {isAvailable && (
                        <Button
                            onClick={() => onStart(machine)}
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#01B5E5] text-xs font-bold whitespace-nowrap text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md"
                        >
                            <Play className="size-3.5 fill-current" />
                            <span>Start Cycle</span>
                        </Button>
                    )}

                    {isReserved && (
                        <Button
                            onClick={() => onStart(machine)}
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 text-xs font-bold whitespace-nowrap text-white shadow-sm shadow-emerald-500/20 transition-all hover:bg-emerald-500 hover:shadow-md"
                        >
                            <Play className="size-3.5 fill-current" />
                            <span>Load & Start Cycle</span>
                        </Button>
                    )}

                    {isRunning && (
                        <Button
                            onClick={() => onComplete(machine.id)}
                            variant="outline"
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-2xl border-sky-300 bg-sky-50/50 text-xs font-bold whitespace-nowrap text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                        >
                            <CheckCircle2 className="size-3.5" />
                            <span>Mark Finished</span>
                        </Button>
                    )}

                    {isCompleted && (
                        <Button
                            onClick={() => onClear(machine.id)}
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-2xl bg-amber-500 text-xs font-bold whitespace-nowrap text-white shadow-sm shadow-amber-500/20 transition-all hover:bg-amber-600 hover:shadow-md"
                        >
                            <RotateCcw className="size-3.5" />
                            <span>Unload Laundry</span>
                        </Button>
                    )}

                    {(isMaintenance || isOutOfOrder) && (
                        <Button
                            onClick={() => onUpdateStatus(machine)}
                            variant="outline"
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-2xl border-slate-200 text-xs font-bold whitespace-nowrap text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300"
                        >
                            <Wrench className="size-3.5" />
                            <span>Update Status</span>
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default memo(AnimatedMachineUnit);
