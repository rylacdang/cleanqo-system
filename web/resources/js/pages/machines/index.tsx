import { useOperationGuard } from '@/hooks/use-operation-guard';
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
import { logs } from '@/routes/machines';
import { Input } from '@/components/ui/input';
import AnimatedMachineUnit from './components/animated-machine-unit';
import CompactMachineCard from './components/compact-machine-card';
import EditMachineModal from './partials/edit';

import type {
    CycleModeOption,
    MachineCycle,
    MachineItem,
    MachineMetrics,
    MachineStatus,
    MachineStatusOption as StatusOption,
    MachineTypeOption,
} from '@/types/machine';

export type {
    CycleModeOption,
    MachineCycle,
    MachineItem,
    MachineMetrics,
    MachineStatus,
    MachineTypeOption,
    StatusOption,
};

interface Props {
    machines: {
        data: MachineItem[];
    };
    metrics: MachineMetrics;
    filters?: {
        status?: string | null;
        search?: string | null;
        view?: 'animated' | 'compact' | null;
    };
    statuses?: StatusOption[];
    cycle_modes?: CycleModeOption[];
    types?: MachineTypeOption[];
}

export default function MachineMonitorIndex({
    machines,
    metrics,
    filters,
}: Props) {
    const ensureOperationOpen = useOperationGuard();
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
    const [isEditOpen, setIsEditOpen] = useState(false);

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

    const handleViewModeChange = useCallback(
        (mode: 'animated' | 'compact') => {
            setViewMode(mode);
            syncUrl(selectedTab, appliedSearch, mode);
        },
        [selectedTab, appliedSearch, syncUrl],
    );

    const handleSearchChange = (val: string) => {
        setSearchInput(val);
        // Automatically clear search filter if user empties input
        if (val === '' && appliedSearch !== '') {
            setAppliedSearch('');
            syncUrl(selectedTab, '', viewMode);
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setAppliedSearch(searchInput);
        syncUrl(selectedTab, searchInput, viewMode);
    };

    const handleClearSearch = () => {
        setSearchInput('');
        setAppliedSearch('');
        syncUrl(selectedTab, '', viewMode);
    };

    // Set of recently toasted machine status keys to prevent duplicate toasts between local timer and server polling
    const recentlyToastedRef = useRef<Set<string>>(new Set());

    // Unified notification helper for machine cycle completions
    const notifyCycleCompleted = useCallback(
        (machine: { id: number; code?: string; name?: string }) => {
            const toastKey = `${machine.id}-completed`;
            if (recentlyToastedRef.current.has(toastKey)) {
                return;
            }
            recentlyToastedRef.current.add(toastKey);
            setTimeout(() => {
                recentlyToastedRef.current.delete(toastKey);
            }, 8000);

            const unitName = machine.code
                ? `${machine.code} (${machine.name})`
                : `Machine #${machine.id}`;

            gooeyToast.success('Cycle Completed', {
                description: `${unitName} has finished its cycle and is ready for unload.`,
            });
        },
        [],
    );

    // Notification helper when machine is unloaded and released to available
    const notifyMachineUnloaded = useCallback(
        (machine: { id: number; code?: string; name?: string }) => {
            const toastKey = `${machine.id}-available`;
            if (recentlyToastedRef.current.has(toastKey)) {
                return;
            }
            recentlyToastedRef.current.add(toastKey);
            setTimeout(() => {
                recentlyToastedRef.current.delete(toastKey);
            }, 8000);

            const unitName = machine.code
                ? `${machine.code} (${machine.name})`
                : `Machine #${machine.id}`;

            gooeyToast.success('Machine Unloaded', {
                description: `${unitName} is now empty and available for next customer.`,
            });
        },
        [],
    );

    // Notification helper for other operational status changes (e.g., maintenance, out of order, in cycle)
    const notifyMachineStatusChanged = useCallback(
        (
            machine: {
                id: number;
                code?: string;
                name?: string;
                status: string;
            },
            _prevStatus: string,
        ) => {
            const toastKey = `${machine.id}-${machine.status}`;
            if (recentlyToastedRef.current.has(toastKey)) {
                return;
            }
            recentlyToastedRef.current.add(toastKey);
            setTimeout(() => {
                recentlyToastedRef.current.delete(toastKey);
            }, 8000);

            const unitName = machine.code
                ? `${machine.code} (${machine.name})`
                : `Machine #${machine.id}`;

            const statusLabels: Record<string, string> = {
                available: 'Available',
                running: 'In Cycle',
                completed: 'Completed',
                maintenance: 'Under Maintenance',
                out_of_order: 'Out of Order',
                reserved: 'Reserved',
            };

            const newLabel = statusLabels[machine.status] || machine.status;

            if (
                machine.status === 'maintenance' ||
                machine.status === 'out_of_order'
            ) {
                gooeyToast.warning('Machine Status Updated', {
                    description: `${unitName} marked as ${newLabel}.`,
                });
            } else if (machine.status === 'running') {
                gooeyToast.info('Cycle Started', {
                    description: `${unitName} started a new cycle.`,
                });
            } else {
                gooeyToast.info('Machine Status Updated', {
                    description: `${unitName} status adjusted to ${newLabel}.`,
                });
            }
        },
        [],
    );

    // Track previous machine statuses to detect remote updates from mobile
    const prevMachineStatusRef = useRef<Map<number, string>>(new Map());
    const isFirstMountRef = useRef(true);

    const machineList = useMemo(() => {
        return Array.isArray(machines) ? machines : (machines?.data ?? []);
    }, [machines]);

    useEffect(() => {
        if (machineList.length === 0) return;

        if (isFirstMountRef.current) {
            isFirstMountRef.current = false;
            const initialMap = new Map<number, string>();
            machineList.forEach((m) => {
                initialMap.set(m.id, m.status);
            });
            prevMachineStatusRef.current = initialMap;
            return;
        }

        machineList.forEach((m) => {
            const prevStatus = prevMachineStatusRef.current.get(m.id);
            if (prevStatus && prevStatus !== m.status) {
                if (m.status === 'completed') {
                    notifyCycleCompleted(m);
                } else if (
                    prevStatus === 'completed' &&
                    m.status === 'available'
                ) {
                    notifyMachineUnloaded(m);
                } else {
                    notifyMachineStatusChanged(m, prevStatus);
                }
            }
        });

        const updatedMap = new Map<number, string>();
        machineList.forEach((m) => {
            updatedMap.set(m.id, m.status);
        });
        prevMachineStatusRef.current = updatedMap;
    }, [
        machineList,
        notifyCycleCompleted,
        notifyMachineUnloaded,
        notifyMachineStatusChanged,
    ]);

    // Live Server Telemetry Polling (every 3s when machines running, 5s otherwise)
    useEffect(() => {
        const poll = () => {
            if (document.visibilityState === 'visible') {
                router.reload({
                    only: ['machines', 'metrics'],
                });
            }
        };

        const pollInterval = metrics.running > 0 ? 3000 : 5000;
        const interval = setInterval(poll, pollInterval);

        const handleVisibilityOrFocus = () => {
            if (document.visibilityState === 'visible') {
                poll();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityOrFocus);
        window.addEventListener('focus', handleVisibilityOrFocus);

        return () => {
            clearInterval(interval);
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityOrFocus,
            );
            window.removeEventListener('focus', handleVisibilityOrFocus);
        };
    }, [metrics.running]);

    // Ref to debounce server reload requests upon cycle completions
    const reloadDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(
        null,
    );

    // Automatic transition callback when any machine countdown finishes during active session
    const handleCycleFinished = useCallback(
        (machineId: number) => {
            const targetMachine = machineList.find((m) => m.id === machineId);
            notifyCycleCompleted(
                targetMachine || {
                    id: machineId,
                    code: `Machine #${machineId}`,
                    name: '',
                },
            );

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
        [machineList, notifyCycleCompleted],
    );

    const handleOpenEdit = useCallback(
        (machine: MachineItem) => {
            if (!ensureOperationOpen()) return;
            setSelectedMachine(machine);
            setIsEditOpen(true);
        },
        [ensureOperationOpen],
    );

    // Stacked physical bays (Bay 1 to 5: Top Dryer & Bottom Washer)
    const stackedBays = useMemo(() => {
        const bays: Array<{
            bayNumber: number;
            dryer?: MachineItem;
            washer?: MachineItem;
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
            bays.push({ bayNumber: bay, dryer, washer });
        }

        return bays;
    }, [machineList]);

    // Filter machines based on selected tab and search
    const filteredMachines = useMemo(() => {
        return machineList.filter((m) => {
            // Equipment Type filter
            if (selectedTab === 'washers' && m.type !== 'washer') return false;
            if (selectedTab === 'dryers' && m.type !== 'dryer') return false;

            // Status filter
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
                const matchType = (m.type || '').toLowerCase().includes(q);
                const matchBay = m.stack_bay
                    ? `bay ${m.stack_bay}`.includes(q)
                    : false;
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
                    matchType ||
                    matchBay ||
                    matchModel ||
                    matchCustomer ||
                    matchOrder
                );
            }

            return true;
        });
    }, [machineList, selectedTab, appliedSearch]);

    const attentionCount =
        metrics.completed + metrics.maintenance + metrics.out_of_order;

    return (
        <>
            <Head title="Machine Monitor" />

            <div className="space-y-6 p-3 sm:p-6 lg:p-8">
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
                            countdowns, and maintenance logs for 5 stacked bays
                            (5 commercial washers and 5 high-efficiency dryers).
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        {/* View Switcher: Animated vs Compact */}
                        <div className="flex items-center rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                            <button
                                type="button"
                                onClick={() => handleViewModeChange('animated')}
                                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all sm:px-3 sm:text-xs ${
                                    viewMode === 'animated'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                }`}
                            >
                                <Waves className="size-3.5" />
                                <span>Animated Bays</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleViewModeChange('compact')}
                                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all sm:px-3 sm:text-xs ${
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
                            className="inline-flex h-9 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 text-[11px] font-bold text-slate-700 shadow-xs transition-all hover:bg-slate-50 sm:h-10 sm:gap-2 sm:px-4 sm:text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <History className="size-3.5 text-slate-500 sm:size-4" />
                            <span>Activity Logs</span>
                        </Link>
                    </div>
                </div>

                {/* Metric Summary Stat Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                    {/* Total Units */}
                    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5] sm:size-11 sm:rounded-2xl">
                            <Cpu className="size-4 sm:size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                                Total Fleet
                            </span>
                            <div className="text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
                                {metrics.total}{' '}
                                <span className="text-[11px] font-semibold text-slate-400 sm:text-xs">
                                    Units
                                </span>
                            </div>
                            <p className="text-[10px] font-semibold text-slate-400">
                                {metrics.washers_total ?? 5} Wash •{' '}
                                {metrics.dryers_total ?? 5} Dry
                            </p>
                        </div>
                    </div>

                    {/* Active In Use */}
                    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500 sm:size-11 sm:rounded-2xl">
                            <Waves className="size-4 sm:size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                                Running
                            </span>
                            <div className="text-lg font-extrabold text-sky-600 sm:text-xl dark:text-sky-400">
                                {metrics.running}{' '}
                                <span className="text-[11px] font-semibold text-slate-400 sm:text-xs">
                                    in use
                                </span>
                            </div>
                            <p className="text-[10px] font-semibold text-slate-400">
                                {metrics.washers_running ?? 0} wash •{' '}
                                {metrics.dryers_running ?? 0} dry
                            </p>
                        </div>
                    </div>

                    {/* Available */}
                    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 sm:size-11 sm:rounded-2xl">
                            <CheckCircle2 className="size-4 sm:size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                                Ready
                            </span>
                            <div className="text-lg font-extrabold text-emerald-600 sm:text-xl dark:text-emerald-400">
                                {metrics.available}{' '}
                                <span className="text-[11px] font-semibold text-slate-400 sm:text-xs">
                                    available
                                </span>
                            </div>
                            <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                {metrics.washers_available ?? 0} wash •{' '}
                                {metrics.dryers_available ?? 0} dry
                            </p>
                        </div>
                    </div>

                    {/* Needs Attention */}
                    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 sm:size-11 sm:rounded-2xl">
                            <AlertTriangle className="size-4 sm:size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                                Attention
                            </span>
                            <div className="text-lg font-extrabold text-amber-600 sm:text-xl dark:text-amber-400">
                                {attentionCount}{' '}
                                <span className="text-[11px] font-semibold text-slate-400 sm:text-xs">
                                    alert
                                </span>
                            </div>
                            <p className="text-[10px] font-semibold text-slate-400">
                                {metrics.maintenance} maint •{' '}
                                {metrics.out_of_order} issue
                            </p>
                        </div>
                    </div>
                </div>

                {/* Filter and Search Navigation Bar */}
                <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-100 bg-white p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:rounded-3xl sm:p-4 dark:border-slate-800 dark:bg-slate-900">
                    {/* Search with Enter to trigger & Clear Button — Top on mobile, right on desktop */}
                    <form
                        onSubmit={handleSearchSubmit}
                        className="relative order-1 w-full sm:order-2 sm:w-64"
                    >
                        <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400" />
                        <Input
                            type="text"
                            value={searchInput}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Filter units, bay, customers..."
                            className="h-8.5 w-full rounded-xl border-slate-200 bg-slate-50/50 pr-8 pl-8.5 text-xs focus-visible:ring-[#01B5E5] sm:h-9.5 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-800/60"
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

                    {/* Status Tabs — Bottom on mobile, left on desktop */}
                    <div className="order-2 flex scrollbar-none items-center gap-1 overflow-x-auto sm:order-1 sm:flex-wrap sm:gap-1.5">
                        <button
                            type="button"
                            onClick={() => handleTabChange('all')}
                            className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs ${
                                selectedTab === 'all'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                        >
                            All ({metrics.total})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange('washers')}
                            className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs ${
                                selectedTab === 'washers'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                        >
                            Washers ({metrics.washers_total ?? 5})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange('dryers')}
                            className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs ${
                                selectedTab === 'dryers'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                        >
                            Dryers ({metrics.dryers_total ?? 5})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange('running')}
                            className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs ${
                                selectedTab === 'running'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                        >
                            In Cycle ({metrics.running})
                        </button>
                        {metrics.reserved !== undefined &&
                            metrics.reserved > 0 && (
                                <button
                                    type="button"
                                    onClick={() => handleTabChange('reserved')}
                                    className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs ${
                                        selectedTab === 'reserved'
                                            ? 'bg-[#01B5E5] text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    Reserved ({metrics.reserved})
                                </button>
                            )}
                        <button
                            type="button"
                            onClick={() => handleTabChange('available')}
                            className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs ${
                                selectedTab === 'available'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                        >
                            Available ({metrics.available})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange('completed')}
                            className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs ${
                                selectedTab === 'completed'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                        >
                            Completed ({metrics.completed})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange('issues')}
                            className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs ${
                                selectedTab === 'issues'
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                        >
                            Issues ({metrics.maintenance + metrics.out_of_order}
                            )
                        </button>
                    </div>
                </div>

                {/* Machine units grid */}
                {viewMode === 'animated' ? (
                    selectedTab === 'all' && !appliedSearch.trim() ? (
                        /* Stacked 5-Bay Laundromat Visual Twin */
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                            {stackedBays.map((bay) => (
                                <div
                                    key={bay.bayNumber}
                                    className="flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-slate-50/50 p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900/50"
                                >
                                    <div className="flex items-center justify-between border-b border-slate-200/60 px-1 pb-2 dark:border-slate-800">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-xs font-black tracking-wider text-slate-800 uppercase dark:text-slate-100">
                                                Bay {bay.bayNumber}
                                            </span>
                                            <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                                Stacked Pair
                                            </span>
                                        </div>
                                    </div>

                                    {/* Top Dryer */}
                                    {bay.dryer ? (
                                        <div className="flex flex-1 flex-col">
                                            <AnimatedMachineUnit
                                                machine={bay.dryer}
                                                onEdit={handleOpenEdit}
                                                onCycleFinished={
                                                    handleCycleFinished
                                                }
                                            />
                                        </div>
                                    ) : null}

                                    {/* Bottom Washer */}
                                    {bay.washer ? (
                                        <div className="flex flex-1 flex-col">
                                            <AnimatedMachineUnit
                                                machine={bay.washer}
                                                onEdit={handleOpenEdit}
                                                onCycleFinished={
                                                    handleCycleFinished
                                                }
                                            />
                                        </div>
                                    ) : null}
                                </div>
                            ))}
                        </div>
                    ) : (
                        /* Animated moving machines filtered grid */
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                            {filteredMachines.map((machine) => (
                                <AnimatedMachineUnit
                                    key={machine.id}
                                    machine={machine}
                                    onEdit={handleOpenEdit}
                                    onCycleFinished={handleCycleFinished}
                                />
                            ))}
                        </div>
                    )
                ) : (
                    /* Compact specifications view */
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {filteredMachines.map((machine) => (
                            <CompactMachineCard
                                key={machine.id}
                                machine={machine}
                                onEdit={handleOpenEdit}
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
            <EditMachineModal
                machine={selectedMachine}
                open={isEditOpen}
                onOpenChange={setIsEditOpen}
            />
        </>
    );
}
