import { ChevronDown, ChevronUp, Cpu, UserCheck } from 'lucide-react';
import { useState, useMemo } from 'react';
import { Combobox } from '@/components/ui/combobox';
import { Label } from '@/components/ui/label';
import type { MachineOption } from '@/types/booking';

interface StaffOptionItem {
    value: string;
    label: string;
    description: string;
}

interface AssignmentSectionProps {
    machines: MachineOption[];
    availableMachines: MachineOption[];
    selectedMachine: MachineOption | null;
    assignedMachineId: string | number;
    onMachineChange: (machineId: string) => void;
    staffOptions: StaffOptionItem[];
    assignedStaffId: string | number;
    onStaffChange: (staffId: string) => void;
    serviceMode: 'drop_off' | 'self_service';
}

export default function AssignmentSection({
    machines,
    availableMachines,
    selectedMachine,
    assignedMachineId,
    onMachineChange,
    staffOptions,
    assignedStaffId,
    onStaffChange,
    serviceMode,
}: AssignmentSectionProps) {
    const [isAllocationExpanded, setIsAllocationExpanded] = useState(true);

    const dryers = useMemo(() => {
        return machines
            .filter((m) => m.type === 'dryer' || m.code?.startsWith('D'))
            .sort(
                (a, b) =>
                    (a.stack_bay ?? 0) - (b.stack_bay ?? 0) ||
                    a.code.localeCompare(b.code),
            );
    }, [machines]);

    const washers = useMemo(() => {
        return machines
            .filter((m) => m.type === 'washer' || m.code?.startsWith('W'))
            .sort(
                (a, b) =>
                    (a.stack_bay ?? 0) - (b.stack_bay ?? 0) ||
                    a.code.localeCompare(b.code),
            );
    }, [machines]);

    return (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 transition-all sm:rounded-2xl dark:border-slate-800 dark:bg-slate-800/30">
            <button
                type="button"
                onClick={() => setIsAllocationExpanded(!isAllocationExpanded)}
                className="flex w-full items-center justify-between p-2.5 text-left transition-colors hover:bg-slate-100/50 sm:p-3 dark:hover:bg-slate-800/50"
            >
                <div className="flex items-center gap-2.5">
                    <div className="flex size-7 items-center justify-center rounded-xl bg-slate-200/60 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        <Cpu className="size-4" />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-800 sm:text-xs dark:text-slate-200">
                                Machine Bay & Staff Assignment
                            </span>
                            {assignedMachineId ? (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                                    {selectedMachine
                                        ? `Bay ${selectedMachine.code} Assigned`
                                        : 'Bay Allocated'}
                                </span>
                            ) : (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                    Queued
                                </span>
                            )}
                        </div>
                        <p className="text-[10px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                            {assignedMachineId
                                ? selectedMachine
                                    ? `${selectedMachine.type === 'dryer' ? 'Dryer' : 'Washer'} ${selectedMachine.code}${selectedMachine.stack_bay ? ` (Bay ${selectedMachine.stack_bay})` : ''} ready • ${selectedMachine.capacity_kg}kg capacity`
                                    : 'Specific machine assigned'
                                : 'No available machine found — booking will be placed in pending queue.'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500 sm:text-xs dark:text-slate-400">
                    <span className="text-[10px] sm:text-[11px]">
                        {isAllocationExpanded ? 'Hide' : 'Configure'}
                    </span>
                    {isAllocationExpanded ? (
                        <ChevronUp className="size-4" />
                    ) : (
                        <ChevronDown className="size-4" />
                    )}
                </div>
            </button>

            {isAllocationExpanded && (
                <div className="grid grid-cols-1 gap-2.5 border-t border-slate-200/80 p-2.5 pt-2.5 sm:grid-cols-2 sm:p-3 dark:border-slate-800">
                    {/* Machine Bay Selector */}
                    <div className="space-y-1">
                        <div className="flex items-center justify-between">
                            <Label
                                htmlFor="assigned_machine"
                                className="text-xs font-bold text-slate-700 dark:text-slate-300"
                            >
                                Machine Bay Slot
                            </Label>
                            {availableMachines.length > 0 ? (
                                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                    {availableMachines.length} bay
                                    {availableMachines.length > 1
                                        ? 's'
                                        : ''}{' '}
                                    available
                                </span>
                            ) : (
                                <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                    All bays occupied
                                </span>
                            )}
                        </div>
                        <div className="relative">
                            <Cpu className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <select
                                id="assigned_machine"
                                value={assignedMachineId}
                                onChange={(e) =>
                                    onMachineChange(e.target.value)
                                }
                                className="h-9 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-10 text-xs font-medium focus:border-[#01B5E5] focus:ring-2 focus:ring-[#01B5E5]/30 focus:outline-none sm:h-9.5 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                                <option value="">
                                    {availableMachines.length > 0
                                        ? 'Queue / Assign Later'
                                        : 'Queue (No Machine Available)'}
                                </option>
                                {dryers.length > 0 && (
                                    <optgroup label="Dryers">
                                        {dryers.map((m) => (
                                            <option
                                                key={m.id}
                                                value={m.id}
                                                disabled={
                                                    m.status !== 'available' &&
                                                    String(m.id) !==
                                                        String(
                                                            assignedMachineId,
                                                        )
                                                }
                                            >
                                                {m.code}
                                                {m.stack_bay
                                                    ? ` (Bay ${m.stack_bay})`
                                                    : ''}{' '}
                                                —{' '}
                                                {m.status === 'available'
                                                    ? 'Available'
                                                    : `In Use (${m.status})`}
                                            </option>
                                        ))}
                                    </optgroup>
                                )}
                                {washers.length > 0 && (
                                    <optgroup label="Washers">
                                        {washers.map((m) => (
                                            <option
                                                key={m.id}
                                                value={m.id}
                                                disabled={
                                                    m.status !== 'available' &&
                                                    String(m.id) !==
                                                        String(
                                                            assignedMachineId,
                                                        )
                                                }
                                            >
                                                {m.code}
                                                {m.stack_bay
                                                    ? ` (Bay ${m.stack_bay})`
                                                    : ''}{' '}
                                                —{' '}
                                                {m.status === 'available'
                                                    ? 'Available'
                                                    : `In Use (${m.status})`}
                                            </option>
                                        ))}
                                    </optgroup>
                                )}
                            </select>
                        </div>
                    </div>

                    {/* Staff Handler Selector */}
                    <div className="space-y-1">
                        <div className="flex items-center justify-between">
                            <Label
                                htmlFor="assigned_staff"
                                className="text-xs font-bold text-slate-700 dark:text-slate-300"
                            >
                                Assign On-Duty Staff
                            </Label>
                            {serviceMode === 'self_service' && (
                                <span className="text-[10px] font-bold text-slate-400">
                                    (Self-Service)
                                </span>
                            )}
                        </div>
                        <Combobox
                            id="assigned_staff"
                            options={
                                serviceMode === 'self_service'
                                    ? [
                                          {
                                              value: '',
                                              label: 'Self-Service (Customer Operated)',
                                              description:
                                                  'Customer handles own cycle',
                                          },
                                      ]
                                    : staffOptions
                            }
                            value={
                                serviceMode === 'self_service'
                                    ? ''
                                    : String(assignedStaffId)
                            }
                            onValueChange={onStaffChange}
                            disabled={serviceMode === 'self_service'}
                            placeholder={
                                serviceMode === 'self_service'
                                    ? 'Self-Service (Customer Operated)'
                                    : 'Assign Later / Counter Staff'
                            }
                            searchPlaceholder="Search staff name or email..."
                            emptyText="No staff member found."
                            icon={UserCheck}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
