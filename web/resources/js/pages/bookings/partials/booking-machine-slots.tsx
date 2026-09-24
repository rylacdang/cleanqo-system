import { useMemo } from 'react';
import { Cpu, Waves, Wind } from 'lucide-react';
import type { MachineOption } from '@/types/booking';

interface BookingMachineSlotsProps {
    machineList: MachineOption[];
    availableSlots: MachineOption[];
    onOpenMachineIntake: (machineId: number) => void;
}

export default function BookingMachineSlots({
    machineList,
    availableSlots,
    onOpenMachineIntake,
}: BookingMachineSlotsProps) {
    const bays = useMemo(() => {
        const list: Array<{
            bayNumber: number;
            dryer?: MachineOption;
            washer?: MachineOption;
        }> = [];

        for (let bay = 1; bay <= 5; bay++) {
            const dryer = machineList.find(
                (m) =>
                    m.stack_bay === bay &&
                    (m.type === 'dryer' || m.stack_position === 'top'),
            );
            const washer = machineList.find(
                (m) =>
                    m.stack_bay === bay &&
                    (m.type === 'washer' || m.stack_position === 'bottom'),
            );
            list.push({ bayNumber: bay, dryer, washer });
        }

        return list;
    }, [machineList]);

    const availableWashers = availableSlots.filter(
        (m) => m.type === 'washer' || m.code?.startsWith('W'),
    ).length;

    const availableDryers = availableSlots.filter(
        (m) => m.type === 'dryer' || m.code?.startsWith('D'),
    ).length;

    const renderMachineButton = (machine: MachineOption, isTop: boolean) => {
        const isAvailable = machine.status === 'available';
        const isReserved = machine.status === 'reserved';
        const isRunning = machine.status === 'running';
        const isCompleted = machine.status === 'completed';
        const isDryer = machine.type === 'dryer' || isTop;

        return (
            <button
                key={machine.id}
                type="button"
                onClick={() => isAvailable && onOpenMachineIntake(machine.id)}
                disabled={!isAvailable}
                className={`flex w-full flex-col rounded-xl border p-2 text-left transition-all ${
                    isAvailable
                        ? isDryer
                            ? 'cursor-pointer border-amber-200/90 bg-amber-50/40 hover:border-amber-400 hover:bg-amber-100/60 dark:border-amber-900/40 dark:bg-amber-950/20'
                            : 'cursor-pointer border-emerald-200/90 bg-emerald-50/40 hover:border-emerald-400 hover:bg-emerald-100/60 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                        : isReserved
                          ? 'cursor-default border-blue-200 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-950/30'
                          : isRunning
                            ? 'cursor-default border-sky-100 bg-sky-50/30 dark:border-sky-900/30 dark:bg-sky-950/20'
                            : isCompleted
                              ? 'cursor-default border-purple-100 bg-purple-50/30 dark:border-purple-900/30 dark:bg-purple-950/20'
                              : 'cursor-not-allowed border-slate-100 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-800/30'
                }`}
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-slate-900 dark:text-white">
                            {machine.code}
                        </span>
                        <span
                            className={`rounded px-1 py-0.5 text-[8px] font-black uppercase ${
                                isDryer
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                            }`}
                        >
                            {isDryer ? 'Dryer' : 'Washer'}
                        </span>
                    </div>
                    {isDryer ? (
                        <Wind className="size-3 text-amber-500" />
                    ) : (
                        <Waves className="size-3 text-sky-500" />
                    )}
                </div>

                <div className="mt-1 flex items-center gap-1">
                    <span
                        className={`size-1.5 rounded-full ${
                            isAvailable
                                ? 'bg-emerald-500'
                                : isReserved
                                  ? 'bg-blue-500'
                                  : isRunning
                                    ? 'bg-[#01B5E5]'
                                    : isCompleted
                                      ? 'bg-purple-500'
                                      : 'bg-slate-400'
                        }`}
                    />
                    <span
                        className={`text-[9px] font-bold tracking-tight uppercase ${
                            isAvailable
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : isReserved
                                  ? 'text-blue-700 dark:text-blue-300'
                                  : isRunning
                                    ? 'text-sky-700 dark:text-sky-300'
                                    : isCompleted
                                      ? 'text-purple-700 dark:text-purple-300'
                                      : 'text-slate-400'
                        }`}
                    >
                        {isAvailable
                            ? 'Grab Slot'
                            : isReserved
                              ? 'Reserved'
                              : machine.status.replace('_', ' ')}
                    </span>
                </div>
            </button>
        );
    };

    return (
        <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                    <span className="flex size-6 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <Cpu className="size-3.5" />
                    </span>
                    <div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            Live Machine Bay Availability (5 Stacked Bays)
                        </span>
                        <span className="ml-2 text-[11px] text-slate-400">
                            Click any open washer or dryer to start instant
                            intake
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                        {availableWashers} Washers Ready
                    </span>
                    <span className="text-slate-200 dark:text-slate-700">
                        •
                    </span>
                    <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                        <span className="size-2 rounded-full bg-amber-500" />
                        {availableDryers} Dryers Ready
                    </span>
                </div>
            </div>

            {/* 5 Stacked Bays Grid */}
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                {bays.map((bay) => (
                    <div
                        key={bay.bayNumber}
                        className="flex flex-col gap-1.5 rounded-2xl border border-slate-100 bg-slate-50/50 p-2 dark:border-slate-800 dark:bg-slate-800/30"
                    >
                        <div className="flex items-center justify-between px-1">
                            <span className="text-[10.5px] font-black text-slate-700 uppercase dark:text-slate-300">
                                Bay {bay.bayNumber}
                            </span>
                            <span className="text-[8.5px] font-extrabold text-slate-400 uppercase">
                                Stacked
                            </span>
                        </div>

                        {/* Top Dryer */}
                        {bay.dryer
                            ? renderMachineButton(bay.dryer, true)
                            : null}

                        {/* Bottom Washer */}
                        {bay.washer
                            ? renderMachineButton(bay.washer, false)
                            : null}
                    </div>
                ))}
            </div>
        </div>
    );
}
