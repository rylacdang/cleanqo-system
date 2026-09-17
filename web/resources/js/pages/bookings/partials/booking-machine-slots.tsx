import { Cpu } from 'lucide-react';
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
    return (
        <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                    <span className="flex size-6 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <Cpu className="size-3.5" />
                    </span>
                    <div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            Live Machine Bay Availability
                        </span>
                        <span className="ml-2 text-[11px] text-slate-400">
                            Click any open bay to start instant booking
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                        {availableSlots.length} Available
                    </span>
                    <span className="text-slate-200 dark:text-slate-700">
                        •
                    </span>
                    <span className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                        <span className="size-2 rounded-full bg-[#01B5E5]" />
                        {machineList.length - availableSlots.length} In Use
                    </span>
                </div>
            </div>

            {/* Machine Bay Quick Chips */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10">
                {machineList.map((machine) => {
                    const isAvailable = machine.status === 'available';
                    const isReserved = machine.status === 'reserved';
                    const isRunning = machine.status === 'running';
                    const isCompleted = machine.status === 'completed';

                    return (
                        <button
                            key={machine.id}
                            type="button"
                            onClick={() =>
                                isAvailable && onOpenMachineIntake(machine.id)
                            }
                            disabled={!isAvailable}
                            className={`flex flex-col items-center justify-center rounded-2xl border px-2.5 py-2 text-center transition-all ${
                                isAvailable
                                    ? 'cursor-pointer border-emerald-200/80 bg-emerald-50/50 hover:border-emerald-400 hover:bg-emerald-100/70 dark:border-emerald-900/40 dark:bg-emerald-950/30'
                                    : isReserved
                                      ? 'cursor-default border-blue-200 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-950/30'
                                      : isRunning
                                        ? 'cursor-default border-sky-100 bg-sky-50/30 dark:border-sky-900/30 dark:bg-sky-950/20'
                                        : isCompleted
                                          ? 'cursor-default border-purple-100 bg-purple-50/30 dark:border-purple-900/30 dark:bg-purple-950/20'
                                          : 'cursor-not-allowed border-slate-100 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-800/30'
                            }`}
                        >
                            <span className="text-xs font-black text-slate-900 dark:text-white">
                                {machine.code}
                            </span>
                            <div className="mt-0.5 flex items-center gap-1">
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
                })}
            </div>
        </div>
    );
}
