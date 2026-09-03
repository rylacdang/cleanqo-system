import { Head, Link, router } from '@inertiajs/react';
import { gooeyToast } from 'goey-toast';
import {
    Activity,
    AlertTriangle,
    CheckCircle2,
    Cpu,
    History,
    LayoutGrid,
    Search,
    Waves,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clear, complete, logs } from '@/routes/machines';
import { Input } from '@/components/ui/input';
import AnimatedMachineUnit from './components/animated-machine-unit';
import CompactMachineCard from './components/compact-machine-card';
import EditMachineModal from './partials/edit';
import StartCycleModal from './partials/start-cycle';
import UpdateStatusModal from './partials/update-status';

export interface MachineItem {
    id: number;
    name: string;
    code: string;
    status:
        | 'available'
        | 'reserved'
        | 'running'
        | 'completed'
        | 'maintenance'
        | 'out_of_order';
    status_label: string;
    status_badge: string;
    capacity_kg: number;
    capacity_formatted: string;
    model_number: string | null;
    serial_number: string | null;
    wash_duration_minutes: number;
    dry_duration_minutes: number;
    current_customer_name?: string | null;
    current_order_reference?: string | null;
    current_cycle: {
        mode: 'wash' | 'dry' | 'wash_and_dry';
        mode_label: string;
        customer_name: string | null;
        order_reference: string | null;
        notes: string | null;
        started_at: string | null;
        started_at_formatted: string | null;
        ends_at: string | null;
        ends_at_formatted: string | null;
        duration_minutes: number;
        remaining_seconds: number;
        remaining_minutes: number;
        remaining_formatted: string;
        progress_percentage: number;
    } | null;
    total_cycles_count: number;
    last_maintenance_at: string | null;
    last_maintenance_formatted: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

export interface StatusOption {
    value: string;
    label: string;
    badge: string;
}

export interface CycleModeOption {
    value: string;
    label: string;
    default_minutes: number;
}

interface Props {
    machines: {
        data: MachineItem[];
    };
    metrics: {
        total: number;
        available: number;
        reserved?: number;
        running: number;
        completed: number;
        maintenance: number;
        out_of_order: number;
    };
    filters?: {
        status?: string | null;
        search?: string | null;
        view?: 'animated' | 'compact' | null;
    };
    statuses: StatusOption[];
    cycle_modes: CycleModeOption[];
}

export default function MachineMonitorIndex({
    machines,
    metrics,
    filters,
    statuses,
    cycle_modes,
}: Props) {
    const [selectedTab, setSelectedTab] = useState<string>(
        filters?.status || 'all',
    );
    const [searchInput, setSearchInput] = useState<string>(
        filters?.search || '',
    );
    const [appliedSearch, setAppliedSearch] = useState<string>(
        filters?.search || '',
    );
    const [viewMode, setViewMode] = useState<'animated' | 'compact'>(
        filters?.view === 'compact' ? 'compact' : 'animated',
    );

    // Modal state management
    const [selectedMachine, setSelectedMachine] = useState<MachineItem | null>(
        null,
    );
    const [isStartOpen, setIsStartOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isStatusOpen, setIsStatusOpen] = useState(false);

    // Synchronize URL parameters in browser address bar
    const syncUrl = useCallback(
        (tab: string, search: string, view: 'animated' | 'compact') => {
            if (typeof window === 'undefined') return;

            const url = new URL(window.location.href);
            if (tab && tab !== 'all') {
                url.searchParams.set('status', tab);
            } else {
                url.searchParams.delete('status');
            }

            if (search && search.trim()) {
                url.searchParams.set('search', search.trim());
            } else {
                url.searchParams.delete('search');
            }

            if (view && view !== 'animated') {
                url.searchParams.set('view', view);
            } else {
                url.searchParams.delete('view');
            }

            window.history.replaceState({}, '', url.toString());
        },
        [],
    );

    const handleTabChange = useCallback(
        (tab: string) => {
            setSelectedTab(tab);
            syncUrl(tab, appliedSearch, viewMode);
        },
        [appliedSearch, viewMode, syncUrl],
    );

    const handleSearchChange = useCallback(
        (value: string) => {
            setSearchInput(value);
            // When user clears all characters, automatically remove filter and clear URL
            if (value.trim() === '') {
                setAppliedSearch('');
                syncUrl(selectedTab, '', viewMode);
            }
        },
        [selectedTab, viewMode, syncUrl],
    );

    const handleSearchSubmit = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            const trimmed = searchInput.trim();
            setAppliedSearch(trimmed);
            syncUrl(selectedTab, trimmed, viewMode);
        },
        [searchInput, selectedTab, viewMode, syncUrl],
    );

    const handleClearSearch = useCallback(() => {
        setSearchInput('');
        setAppliedSearch('');
        syncUrl(selectedTab, '', viewMode);
    }, [selectedTab, viewMode, syncUrl]);

    const handleViewModeChange = useCallback(
        (mode: 'animated' | 'compact') => {
            setViewMode(mode);
            syncUrl(selectedTab, appliedSearch, mode);
        },
        [selectedTab, appliedSearch, syncUrl],
    );

    // Multi-device synchronization heartbeat (only active if machines are running)
    useEffect(() => {
        if (metrics.running === 0) return;

        const interval = setInterval(() => {
            router.reload({
                only: ['machines', 'metrics'],
            });
        }, 20000);

        return () => clearInterval(interval);
    }, [metrics.running]);

    // Ref to debounce server reload requests upon cycle completions
    const reloadDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(
        null,
    );

    // Automatic transition callback when any machine countdown finishes during active session
    const handleCycleFinished = useCallback(
        (machineId: number) => {
            const targetMachine = machines.data.find((m) => m.id === machineId);
            const unitName = targetMachine
                ? `${targetMachine.code} (${targetMachine.name})`
                : `Machine #${machineId}`;

            gooeyToast.success('Cycle Completed', {
                description: `${unitName} has finished its cycle and is ready for unload.`,
            });

            // Debounce silent partial reload to prevent network collision if multiple units finish together
            if (reloadDebounceRef.current) {
                clearTimeout(reloadDebounceRef.current);
            }

            reloadDebounceRef.current = setTimeout(() => {
                router.reload({
                    only: ['machines', 'metrics'],
                });
            }, 1200);
        },
        [machines.data],
    );

    const handleOpenStart = useCallback((machine: MachineItem) => {
        setSelectedMachine(machine);
        setIsStartOpen(true);
    }, []);

    const handleOpenEdit = useCallback((machine: MachineItem) => {
        setSelectedMachine(machine);
        setIsEditOpen(true);
    }, []);

    const handleOpenStatus = useCallback((machine: MachineItem) => {
        setSelectedMachine(machine);
        setIsStatusOpen(true);
    }, []);

    const handleComplete = useCallback((machineId: number) => {
        router.post(complete.post(machineId).url, {}, { preserveScroll: true });
    }, []);

    const handleClear = useCallback((machineId: number) => {
        router.post(clear.post(machineId).url, {}, { preserveScroll: true });
    }, []);

    // Filter machines based on selected tab and search
    const filteredMachines = useMemo(() => {
        return machines.data.filter((m) => {
            // Tab filter
            if (selectedTab === 'available' && m.status !== 'available')
                return false;
            if (selectedTab === 'reserved' && m.status !== 'reserved')
                return false;
            if (selectedTab === 'running' && m.status !== 'running')
                return false;
            if (selectedTab === 'completed' && m.status !== 'completed')
                return false;
            if (
                selectedTab === 'issues' &&
                m.status !== 'maintenance' &&
                m.status !== 'out_of_order'
            ) {
                return false;
            }

            // Search filter (triggered on Enter or cleared automatically)
            if (appliedSearch.trim()) {
                const q = appliedSearch.toLowerCase();
                const matchCode = m.code.toLowerCase().includes(q);
                const matchName = m.name.toLowerCase().includes(q);
                const matchModel = (m.model_number || '')
                    .toLowerCase()
                    .includes(q);
                const matchCustomer = (m.current_cycle?.customer_name || '')
                    .toLowerCase()
                    .includes(q);
                const matchOrder = (m.current_cycle?.order_reference || '')
                    .toLowerCase()
                    .includes(q);

                return (
                    matchCode ||
                    matchName ||
                    matchModel ||
                    matchCustomer ||
                    matchOrder
                );
            }

            return true;
        });
    }, [machines.data, selectedTab, appliedSearch]);

    const attentionCount =
        metrics.completed + metrics.maintenance + metrics.out_of_order;

    return (
        <>
            <Head title="Machine Monitor - Cleanqo" />

            <div className="space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Header Section */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                <Activity className="size-4" />
                            </span>
                            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Live Machine Monitor
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Real-time operational status, live-ticking cycle
                            countdowns, and maintenance logs for all 10
                            commercial all-in-one washer-dryers.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* View Switcher: Animated vs Compact */}
                        <div className="flex items-center rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                            <button
                                type="button"
                                onClick={() => handleViewModeChange('animated')}
                                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                                    viewMode === 'animated'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                }`}
                            >
                                <Waves className="size-3.5" />
                                <span>Animated Bay</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleViewModeChange('compact')}
                                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                                    viewMode === 'compact'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                }`}
                            >
                                <LayoutGrid className="size-3.5" />
                                <span>Compact</span>
                            </button>
                        </div>

                        <Link
                            href={logs.get().url}
                            className="inline-flex h-10 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-xs transition-all hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <History className="size-4 text-slate-500" />
                            <span>Activity Logs</span>
                        </Link>
                    </div>
                </div>

                {/* Metric Summary Stat Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Total Units */}
                    <div className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-[#01B5E5]">
                            <Cpu className="size-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                                Total Units
                            </span>
                            <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                                {metrics.total}{' '}
                                <span className="text-xs font-semibold text-slate-400">
                                    All-in-One
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Active In Use */}
                    <div className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-500">
                            <Waves className="size-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                                Running Cycles
                            </span>
                            <div className="text-xl font-extrabold text-sky-600 dark:text-sky-400">
                                {metrics.running}{' '}
                                <span className="text-xs font-semibold text-slate-400">
                                    in use
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Available */}
                    <div className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                            <CheckCircle2 className="size-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                                Ready for Load
                            </span>
                            <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                                {metrics.available}{' '}
                                <span className="text-xs font-semibold text-slate-400">
                                    available
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Needs Attention */}
                    <div className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
                            <AlertTriangle className="size-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                                Needs Attention
                            </span>
                            <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
                                {attentionCount}{' '}
                                <span className="text-xs font-semibold text-slate-400">
                                    ({metrics.completed} done,{' '}
                                    {metrics.maintenance + metrics.out_of_order}{' '}
                                    alert)
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filter and Search Navigation Bar */}
                <div className="flex flex-col gap-3 rounded-3xl border border-slate-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
                    {/* Status Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => handleTabChange('all')}
                            className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition-all ${
                                selectedTab === 'all'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        >
                            All Units ({metrics.total})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange('running')}
                            className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition-all ${
                                selectedTab === 'running'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        >
                            In Cycle ({metrics.running})
                        </button>
                        {metrics.reserved !== undefined &&
                            metrics.reserved > 0 && (
                                <button
                                    type="button"
                                    onClick={() => handleTabChange('reserved')}
                                    className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition-all ${
                                        selectedTab === 'reserved'
                                            ? 'bg-[#01B5E5] text-white shadow-xs'
                                            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    Reserved ({metrics.reserved})
                                </button>
                            )}
                        <button
                            type="button"
                            onClick={() => handleTabChange('available')}
                            className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition-all ${
                                selectedTab === 'available'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        >
                            Available ({metrics.available})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange('completed')}
                            className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition-all ${
                                selectedTab === 'completed'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        >
                            Completed ({metrics.completed})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange('issues')}
                            className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition-all ${
                                selectedTab === 'issues'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        >
                            Maintenance / Issue (
                            {metrics.maintenance + metrics.out_of_order})
                        </button>
                    </div>

                    {/* Search with Enter to trigger & Clear Button */}
                    <form
                        onSubmit={handleSearchSubmit}
                        className="relative w-full sm:w-64"
                    >
                        <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            type="text"
                            value={searchInput}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Filter units, customers..."
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pr-8 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                        />
                        {searchInput && (
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            >
                                <X className="size-3.5" />
                            </button>
                        )}
                    </form>
                </div>

                {/* 10 Machine Units Grid */}
                {viewMode === 'animated' ? (
                    /* ANIMATED MOVING MACHINES BAY VIEW */
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                        {filteredMachines.map((machine) => (
                            <AnimatedMachineUnit
                                key={machine.id}
                                machine={machine}
                                onStart={handleOpenStart}
                                onComplete={handleComplete}
                                onClear={handleClear}
                                onEdit={handleOpenEdit}
                                onUpdateStatus={handleOpenStatus}
                                onCycleFinished={handleCycleFinished}
                            />
                        ))}
                    </div>
                ) : (
                    /* COMPACT SPECIFICATIONS VIEW */
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {filteredMachines.map((machine) => (
                            <CompactMachineCard
                                key={machine.id}
                                machine={machine}
                                onStart={handleOpenStart}
                                onComplete={handleComplete}
                                onClear={handleClear}
                                onEdit={handleOpenEdit}
                                onUpdateStatus={handleOpenStatus}
                                onCycleFinished={handleCycleFinished}
                            />
                        ))}
                    </div>
                )}

                {filteredMachines.length === 0 && (
                    <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white py-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <Activity className="size-8 text-slate-300" />
                        <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-300">
                            No machines match the selected filter.
                        </p>
                        <p className="text-xs text-slate-400">
                            Try selecting a different filter tab or clearing
                            your search.
                        </p>
                    </div>
                )}
            </div>

            {/* Modals */}
            <StartCycleModal
                machine={selectedMachine}
                cycleModes={cycle_modes}
                open={isStartOpen}
                onOpenChange={setIsStartOpen}
            />

            <EditMachineModal
                machine={selectedMachine}
                open={isEditOpen}
                onOpenChange={setIsEditOpen}
            />

            <UpdateStatusModal
                machine={selectedMachine}
                statuses={statuses}
                open={isStatusOpen}
                onOpenChange={setIsStatusOpen}
            />
        </>
    );
}
