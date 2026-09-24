import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    ArrowLeft,
    CheckCircle2,
    History,
    Play,
    RotateCcw,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { index, logs } from '@/routes/machines';
import {
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableEmpty,
    DataTableHead,
    DataTableHeader,
    DataTableRow,
} from '@/components/data-table';
import Filterable, { FilterableSelect } from '@/components/filterable';
import Pagination, { type PaginationLink } from '@/components/pagination';

import type { MachineLogItem, MachineOption } from '@/types/machine';

export type { MachineLogItem };

interface Props {
    logs: {
        data: MachineLogItem[];
        links?: PaginationLink[] | Record<string, string | null>;
        meta?: {
            current_page: number;
            from: number | null;
            last_page: number;
            links: PaginationLink[];
            path: string;
            per_page: number;
            to: number | null;
            total: number;
        };
        current_page?: number;
        last_page?: number;
        total?: number;
        from?: number | null;
        to?: number | null;
    };
    machines: MachineOption[];
    filters?: {
        machine_id?: number | null;
        action?: string | null;
    };
}

export default function MachineLogsIndex({
    logs: paginatedLogs,
    machines,
    filters,
}: Props) {
    const [selectedMachine, setSelectedMachine] = useState<string>(
        filters?.machine_id ? String(filters.machine_id) : 'all',
    );
    const [selectedAction, setSelectedAction] = useState<string>(
        filters?.action || 'all',
    );

    const totalCount = paginatedLogs.meta?.total ?? paginatedLogs.total ?? 0;
    const paginationLinks =
        paginatedLogs.meta?.links ||
        (Array.isArray(paginatedLogs.links) ? paginatedLogs.links : []);

    const applyFilters = (machineId: string, action: string) => {
        router.visit(
            logs.get({
                query: {
                    machine_id: machineId !== 'all' ? machineId : undefined,
                    action: action !== 'all' ? action : undefined,
                },
            }),
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleMachineChange = (val: string) => {
        setSelectedMachine(val);
        applyFilters(val, selectedAction);
    };

    const handleActionChange = (val: string) => {
        setSelectedAction(val);
        applyFilters(selectedMachine, val);
    };

    const getActionBadge = (action: string) => {
        switch (action) {
            case 'cycle_started':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide whitespace-nowrap text-sky-600 uppercase">
                        <Play className="size-2.5 fill-current" />
                        Started
                    </span>
                );
            case 'cycle_completed':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide whitespace-nowrap text-emerald-600 uppercase">
                        <CheckCircle2 className="size-3" />
                        Completed
                    </span>
                );
            case 'unloaded':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide whitespace-nowrap text-amber-600 uppercase">
                        <RotateCcw className="size-3" />
                        Unloaded
                    </span>
                );
            case 'maintenance_logged':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/20 bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide whitespace-nowrap text-purple-600 uppercase">
                        <Wrench className="size-3" />
                        Maintenance
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide whitespace-nowrap text-slate-600 uppercase dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Activity className="size-3" />
                        Status Changed
                    </span>
                );
        }
    };

    return (
        <>
            <Head title="Machine Operational Logs" />

            <div className="space-y-4 p-3 sm:space-y-6 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <Link
                                href={index.get().url}
                                className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5] transition-all hover:bg-sky-500/20"
                            >
                                <ArrowLeft className="size-4" />
                            </Link>
                            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Machine Activity & Audit Logs
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Complete historical record of machine cycles, unload
                            actions, and maintenance events.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            href={index.get().url}
                            className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#01B5E5] px-3.5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md sm:h-10 sm:rounded-2xl sm:px-4"
                        >
                            <Activity className="size-4" />
                            <span>Live Monitor</span>
                        </Link>
                    </div>
                </div>

                {/* Table Container */}
                <div className="rounded-2xl border border-slate-100 bg-white shadow-xs sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900">
                    <Filterable
                        title="Operational Audit Logs"
                        total={totalCount}
                    >
                        <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:grid-cols-2 sm:items-center sm:gap-2.5">
                            <FilterableSelect
                                value={selectedMachine}
                                onValueChange={handleMachineChange}
                                placeholder="All Machines"
                                className="w-full sm:w-52"
                                options={[
                                    {
                                        label: 'All Machines (10 Units)',
                                        value: 'all',
                                    },
                                    ...machines.map((m) => {
                                        const isDryer = m.type === 'dryer';
                                        const typeStr = isDryer
                                            ? 'Dryer'
                                            : 'Washer';
                                        const bayStr = m.stack_bay
                                            ? `Bay ${m.stack_bay}`
                                            : '';
                                        const tag = [bayStr, typeStr]
                                            .filter(Boolean)
                                            .join(' • ');
                                        return {
                                            label: `${m.code}${tag ? ` [${tag}]` : ''}`,
                                            value: String(m.id),
                                        };
                                    }),
                                ]}
                            />
                            <FilterableSelect
                                value={selectedAction}
                                onValueChange={handleActionChange}
                                placeholder="All Actions"
                                className="w-full sm:w-44"
                                options={[
                                    { label: 'All Actions', value: 'all' },
                                    {
                                        label: 'Cycle Started',
                                        value: 'cycle_started',
                                    },
                                    {
                                        label: 'Cycle Completed',
                                        value: 'cycle_completed',
                                    },
                                    { label: 'Unloaded', value: 'unloaded' },
                                    {
                                        label: 'Maintenance Logged',
                                        value: 'maintenance_logged',
                                    },
                                    {
                                        label: 'Status Changed',
                                        value: 'status_changed',
                                    },
                                ]}
                            />
                        </div>
                    </Filterable>

                    <DataTable className="min-w-[860px]">
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-4 whitespace-nowrap sm:pl-6">
                                    Unit
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Action
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Cycle Mode
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Duration
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Customer / Ref
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Triggered By
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Timestamp
                                </DataTableHead>
                                <DataTableHead className="pr-4 whitespace-nowrap sm:pr-6">
                                    Notes
                                </DataTableHead>
                            </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                            {paginatedLogs.data.length === 0 ? (
                                <DataTableEmpty
                                    colSpan={8}
                                    icon={History}
                                    message="No machine activity logs recorded yet."
                                />
                            ) : (
                                paginatedLogs.data.map((log) => (
                                    <DataTableRow key={log.id}>
                                        <DataTableCell className="py-2.5 pl-4 whitespace-nowrap sm:py-3 sm:pl-6">
                                            <div className="flex items-center gap-2 sm:gap-2.5">
                                                <div
                                                    className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-black text-white shadow-xs sm:size-8 sm:rounded-xl sm:text-[11px] ${
                                                        log.machine_code?.startsWith(
                                                            'D',
                                                        )
                                                            ? 'bg-gradient-to-br from-amber-400 to-orange-500'
                                                            : 'bg-gradient-to-br from-sky-400 to-[#01B5E5]'
                                                    }`}
                                                >
                                                    {log.machine_code}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                                        {log.machine_name}
                                                    </span>
                                                    <span className="text-[10px] font-semibold text-slate-400">
                                                        {log.machine_code?.startsWith(
                                                            'D',
                                                        )
                                                            ? 'Top Dryer'
                                                            : 'Bottom Washer'}
                                                    </span>
                                                </div>
                                            </div>
                                        </DataTableCell>
                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            {getActionBadge(log.action)}
                                        </DataTableCell>
                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                {log.cycle_mode_label || '-'}
                                            </span>
                                        </DataTableCell>
                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {log.duration_minutes
                                                    ? `${log.duration_minutes} mins`
                                                    : '-'}
                                            </span>
                                        </DataTableCell>
                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            {log.customer_name ? (
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                                        {log.customer_name}
                                                    </span>
                                                    <span className="font-mono text-[10px] text-slate-400">
                                                        {log.order_reference}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400">
                                                    -
                                                </span>
                                            )}
                                        </DataTableCell>
                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {log.triggered_by?.name ||
                                                    'System / Timer'}
                                            </span>
                                        </DataTableCell>
                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                {log.created_at_formatted}
                                            </span>
                                        </DataTableCell>
                                        <DataTableCell className="max-w-xs truncate py-2.5 pr-4 text-xs text-slate-500 sm:py-3 sm:pr-6">
                                            {log.notes || '-'}
                                        </DataTableCell>
                                    </DataTableRow>
                                ))
                            )}
                        </DataTableBody>
                    </DataTable>

                    {/* Pagination */}
                    {paginationLinks.length > 0 && (
                        <Pagination
                            links={paginationLinks}
                            total={totalCount}
                            from={
                                paginatedLogs.meta?.from ??
                                paginatedLogs.from ??
                                0
                            }
                            to={paginatedLogs.meta?.to ?? paginatedLogs.to ?? 0}
                            itemLabel="logs"
                        />
                    )}
                </div>
            </div>
        </>
    );
}
