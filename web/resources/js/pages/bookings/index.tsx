import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    CalendarCheck,
    Clock,
    Cpu,
    Eye,
    MoreVertical,
    Plus,
    Search,
    Sparkles,
    Trash2,
    UserCheck,
    Waves,
    X,
    Zap,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { destroy } from '@/routes/bookings';
import {
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableEmpty,
    DataTableHead,
    DataTableHeader,
    DataTableRow,
} from '@/components/data-table';
import Pagination, { type PaginationLink } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import AssignModal, { type BookingItem } from './partials/assign-modal';
import BookingDetailModal from './partials/booking-detail-modal';
import NewBookingModal, {
    type CustomerOption,
    type StaffOption,
    type MachineOption,
    type SupplyOption,
} from './partials/new-booking-modal';

export interface StatusOption {
    value: string;
    label: string;
    badge?: string;
}

export interface ServiceTypeOption {
    value: string;
    label: string;
    price_per_load: number;
    badge: string;
}

interface Props {
    bookings: {
        data: BookingItem[];
        links?: PaginationLink[];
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
    metrics: {
        total_today: number;
        pending_queue: number;
        assigned_in_progress: number;
        ready_for_pickup: number;
        completed_today: number;
        drop_off_count: number;
        self_service_count: number;
    };
    staff: StaffOption[];
    customers: CustomerOption[];
    machines:
        | {
              data: MachineOption[];
          }
        | MachineOption[];
    filters?: {
        status?: string | null;
        service_type?: string | null;
        staff_id?: number | null;
        search?: string | null;
    };
    statuses: StatusOption[];
    service_types?: ServiceTypeOption[];
    available_supplies?: SupplyOption[];
}

export default function BookingsIndex({
    bookings,
    metrics,
    staff,
    customers,
    machines,
    filters,
    available_supplies = [],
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

    // Safe normalizer for machines collection / array
    const machineList = useMemo(() => {
        if (!machines) return [];
        return Array.isArray(machines) ? machines : machines.data || [];
    }, [machines]);

    // Modal state
    const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(
        null,
    );
    const [isAssignOpen, setIsAssignOpen] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [preselectedMachineId, setPreselectedMachineId] = useState<
        number | null
    >(null);

    // Available machine slots count
    const availableSlots = useMemo(() => {
        return machineList.filter((m) => m.status === 'available');
    }, [machineList]);

    // Stable sorted bookings: active workflows first, completed & cancelled last
    const sortedBookings = useMemo(() => {
        return [...bookings.data].sort((a, b) => {
            const isADone =
                a.status === 'completed' || a.status === 'cancelled';
            const isBDone =
                b.status === 'completed' || b.status === 'cancelled';
            if (isADone && !isBDone) return 1;
            if (!isADone && isBDone) return -1;
            return 0;
        });
    }, [bookings.data]);

    // Helper to get initials
    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((w) => w[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();
    };

    // URL Query Synchronization
    const syncUrl = useCallback((tab: string, search: string) => {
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

        window.history.replaceState({}, '', url.toString());
    }, []);

    const handleTabChange = useCallback(
        (tab: string) => {
            setSelectedTab(tab);
            syncUrl(tab, appliedSearch);

            router.get(
                window.location.pathname,
                {
                    status: tab !== 'all' ? tab : undefined,
                    search: appliedSearch || undefined,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        },
        [appliedSearch, syncUrl],
    );

    const handleSearchChange = useCallback(
        (value: string) => {
            setSearchInput(value);
            if (value.trim() === '') {
                setAppliedSearch('');
                syncUrl(selectedTab, '');
                router.get(
                    window.location.pathname,
                    {
                        status: selectedTab !== 'all' ? selectedTab : undefined,
                    },
                    {
                        preserveState: true,
                        preserveScroll: true,
                        replace: true,
                    },
                );
            }
        },
        [selectedTab, syncUrl],
    );

    const handleSearchSubmit = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            const trimmed = searchInput.trim();
            setAppliedSearch(trimmed);
            syncUrl(selectedTab, trimmed);

            router.get(
                window.location.pathname,
                {
                    status: selectedTab !== 'all' ? selectedTab : undefined,
                    search: trimmed || undefined,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        },
        [searchInput, selectedTab, syncUrl],
    );

    const handleClearSearch = useCallback(() => {
        setSearchInput('');
        setAppliedSearch('');
        syncUrl(selectedTab, '');
        router.get(
            window.location.pathname,
            {
                status: selectedTab !== 'all' ? selectedTab : undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    }, [selectedTab, syncUrl]);

    const handleOpenMachineIntake = (machineId: number) => {
        setPreselectedMachineId(machineId);
        setIsNewBookingOpen(true);
    };

    const handleOpenAssign = (booking: BookingItem) => {
        if (
            booking.status === 'completed' ||
            booking.is_self_service ||
            booking.service_mode === 'self_service'
        ) {
            return;
        }
        setSelectedBooking(booking);
        setIsAssignOpen(true);
    };

    const handleOpenDetail = (booking: BookingItem) => {
        setSelectedBooking(booking);
        setIsDetailOpen(true);
    };

    const handleCancelBooking = (bookingId: number) => {
        const target = bookings.data.find((b) => b.id === bookingId);
        if (!target || target.status !== 'pending') {
            return;
        }
        if (confirm('Are you sure you want to cancel this booking?')) {
            router.delete(destroy.delete(bookingId).url, {
                preserveScroll: true,
            });
        }
    };

    const paginationLinks =
        bookings.meta?.links ||
        (Array.isArray(bookings.links) ? bookings.links : []);

    return (
        <>
            <Head title="Laundry Bookings & Dispatch - Cleanqo" />

            <div className="space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Header Section */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                <CalendarCheck className="size-4" />
                            </span>
                            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Laundry Bookings & Dispatch
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Monitor incoming customer laundry bookings, verify
                            live machine bay availability, and dispatch staff
                            assignments.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            onClick={() => {
                                setPreselectedMachineId(null);
                                setIsNewBookingOpen(true);
                            }}
                            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-4 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md"
                        >
                            <Plus className="size-4" />
                            <span>New Booking Intake</span>
                        </Button>
                    </div>
                </div>

                {/* Live Machine Bay Availability Bar */}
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
                                {machineList.length - availableSlots.length} In
                                Use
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
                                        isAvailable &&
                                        handleOpenMachineIntake(machine.id)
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
                                                  : machine.status.replace(
                                                        '_',
                                                        ' ',
                                                    )}
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Summary Metric Stats */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Today's Bookings */}
                    <div className="flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-4.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-[#01B5E5]">
                            <CalendarCheck className="size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                                Today's Bookings
                            </span>
                            <div className="text-lg font-black text-slate-900 dark:text-white">
                                {metrics.total_today}{' '}
                                <span className="text-xs font-semibold text-slate-400">
                                    ({metrics.drop_off_count} Drop,{' '}
                                    {metrics.self_service_count} Self)
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Pending Queue */}
                    <div className="flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-4.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
                            <AlertCircle className="size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                                Pending Queue
                            </span>
                            <div className="text-lg font-black text-amber-600 dark:text-amber-400">
                                {metrics.pending_queue}{' '}
                                <span className="text-xs font-semibold text-slate-400">
                                    unassigned
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Active In Progress */}
                    <div className="flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-4.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-[#01B5E5]">
                            <Waves className="size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                                Washing & Drying
                            </span>
                            <div className="text-lg font-black text-[#01B5E5]">
                                {metrics.assigned_in_progress}{' '}
                                <span className="text-xs font-semibold text-slate-400">
                                    in process
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Ready for Pickup */}
                    <div className="flex items-center gap-3.5 rounded-3xl border border-slate-100 bg-white p-4.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-500">
                            <Sparkles className="size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                                Ready for Pickup
                            </span>
                            <div className="text-lg font-black text-purple-600 dark:text-purple-400">
                                {metrics.ready_for_pickup}{' '}
                                <span className="text-xs font-semibold text-slate-400">
                                    folded & packed
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Unified Table Container */}
                <div className="rounded-3xl border border-slate-100 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    {/* Filter Tabs & Search Header */}
                    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                        {/* Status Filter Tabs */}
                        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
                            <button
                                type="button"
                                onClick={() => handleTabChange('all')}
                                className={`rounded-2xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                                    selectedTab === 'all'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                            >
                                All Bookings
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTabChange('pending')}
                                className={`rounded-2xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                                    selectedTab === 'pending'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                            >
                                Pending Queue ({metrics.pending_queue})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTabChange('assigned')}
                                className={`rounded-2xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                                    selectedTab === 'assigned'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                            >
                                Assigned
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTabChange('in_progress')}
                                className={`rounded-2xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                                    selectedTab === 'in_progress'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                            >
                                In Progress
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    handleTabChange('ready_for_pickup')
                                }
                                className={`rounded-2xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                                    selectedTab === 'ready_for_pickup'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                            >
                                Ready for Pickup ({metrics.ready_for_pickup})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTabChange('completed')}
                                className={`rounded-2xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                                    selectedTab === 'completed'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                            >
                                Completed ({metrics.completed_today})
                            </button>
                        </div>

                        {/* Search Input with Full Width */}
                        <form
                            onSubmit={handleSearchSubmit}
                            className="relative w-full shrink-0 sm:w-72 lg:w-80"
                        >
                            <Search className="absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-slate-400" />
                            <Input
                                type="text"
                                value={searchInput}
                                onChange={(e) =>
                                    handleSearchChange(e.target.value)
                                }
                                placeholder="Search by code, customer, phone..."
                                className="h-9 w-full rounded-2xl border-slate-200 bg-slate-50/50 pr-8 pl-9 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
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

                    {/* Cleanqo DataTable */}
                    <DataTable>
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-6">
                                    Booking Ref
                                </DataTableHead>
                                <DataTableHead>Customer</DataTableHead>
                                <DataTableHead>Service & Mode</DataTableHead>
                                <DataTableHead>
                                    Turnaround Schedule
                                </DataTableHead>
                                <DataTableHead>Machine Bay</DataTableHead>
                                <DataTableHead>Staff Handler</DataTableHead>
                                <DataTableHead>Status</DataTableHead>
                                <DataTableHead>Total</DataTableHead>
                                <DataTableHead className="pr-6 text-right">
                                    Actions
                                </DataTableHead>
                            </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                            {bookings.data.length === 0 ? (
                                <DataTableEmpty
                                    colSpan={9}
                                    icon={CalendarCheck}
                                    message="No bookings match the selected filter."
                                />
                            ) : (
                                sortedBookings.map((booking) => (
                                    <DataTableRow key={booking.id}>
                                        {/* Booking Ref */}
                                        <DataTableCell className="pl-6 font-bold">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleOpenDetail(booking)
                                                }
                                                className="text-left font-black text-slate-900 transition-colors hover:text-[#01B5E5] dark:text-white dark:hover:text-[#01B5E5]"
                                            >
                                                {booking.booking_code}
                                            </button>
                                            <div className="text-[10px] text-slate-400">
                                                {booking.created_at_formatted}
                                            </div>
                                        </DataTableCell>

                                        {/* Customer */}
                                        <DataTableCell>
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-[#01B5E5] text-[11px] font-black text-white shadow-2xs">
                                                    {getInitials(
                                                        booking.customer_name,
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-extrabold text-slate-900 dark:text-white">
                                                        {booking.customer_name}
                                                    </div>
                                                    {booking.customer_phone && (
                                                        <div className="text-[11px] text-slate-400">
                                                            {
                                                                booking.customer_phone
                                                            }
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </DataTableCell>

                                        {/* Service & Weight */}
                                        <DataTableCell>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span
                                                    className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${booking.service_type_badge}`}
                                                >
                                                    {booking.service_type_short}
                                                </span>
                                                {booking.is_self_service ||
                                                booking.service_mode ===
                                                    'self_service' ? (
                                                    <span className="inline-block rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[9px] font-extrabold text-purple-700 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                                                        Self-Service
                                                    </span>
                                                ) : (
                                                    <span className="inline-block rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[9px] font-extrabold text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300">
                                                        Drop-off
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                                {booking.weight_kg} kg (
                                                {booking.loads_count} Load)
                                            </div>
                                        </DataTableCell>

                                        {/* Turnaround Schedule */}
                                        <DataTableCell>
                                            {booking.service_type !==
                                            'wash_and_dry_and_fold' ? (
                                                <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-[#01B5E5] dark:bg-sky-950/60 dark:text-sky-300">
                                                    <Zap className="size-3.5" />
                                                    <span>
                                                        Immediate (
                                                        {booking.estimated_pickup_formatted ||
                                                            'In-Store'}
                                                        )
                                                    </span>
                                                </div>
                                            ) : (
                                                <div>
                                                    <div className="flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                                                        <Clock className="size-3.5 text-[#01B5E5]" />
                                                        <span>
                                                            {
                                                                booking.estimated_pickup_formatted
                                                            }
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] text-slate-400">
                                                        Drop-off schedule
                                                    </span>
                                                </div>
                                            )}
                                        </DataTableCell>

                                        {/* Machine Bay */}
                                        <DataTableCell>
                                            {booking.assigned_machine ? (
                                                <span className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-[#01B5E5] dark:bg-sky-950/40">
                                                    <Cpu className="size-3" />
                                                    {
                                                        booking.assigned_machine
                                                            .code
                                                    }
                                                </span>
                                            ) : (
                                                <span className="inline-block rounded-xl bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                                    Pending Slot
                                                </span>
                                            )}
                                        </DataTableCell>

                                        {/* Staff Handler */}
                                        <DataTableCell>
                                            {booking.is_self_service ||
                                            booking.service_mode ===
                                                'self_service' ? (
                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-[10px] font-extrabold text-purple-700 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                                                    <span className="size-1.5 rounded-full bg-purple-500" />
                                                    <span>
                                                        Self-Service (DIY)
                                                    </span>
                                                </span>
                                            ) : booking.assigned_staff ? (
                                                <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                                                    <UserCheck className="size-3.5 text-emerald-500" />
                                                    <span>
                                                        {
                                                            booking
                                                                .assigned_staff
                                                                .name
                                                        }
                                                    </span>
                                                </div>
                                            ) : booking.status ===
                                              'completed' ? (
                                                <span className="text-xs font-semibold text-slate-400">
                                                    —
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleOpenAssign(
                                                            booking,
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/50 px-2 py-0.5 text-[11px] font-bold text-[#01B5E5] hover:bg-sky-100/80 dark:border-sky-900/60 dark:bg-sky-950/30"
                                                >
                                                    <Plus className="size-3" />
                                                    <span>Assign Staff</span>
                                                </button>
                                            )}
                                        </DataTableCell>

                                        {/* Status */}
                                        <DataTableCell>
                                            <span
                                                className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${booking.status_badge}`}
                                            >
                                                {booking.status_label}
                                            </span>
                                        </DataTableCell>

                                        {/* Total */}
                                        <DataTableCell>
                                            <div className="font-black text-slate-900 dark:text-white">
                                                ₱
                                                {booking.total_amount.toFixed(
                                                    2,
                                                )}
                                            </div>
                                            <div
                                                className={`text-[10px] font-extrabold uppercase ${
                                                    booking.payment_status ===
                                                    'paid'
                                                        ? 'text-emerald-600'
                                                        : 'text-slate-400'
                                                }`}
                                            >
                                                {booking.payment_status}
                                            </div>
                                        </DataTableCell>

                                        {/* Actions */}
                                        <DataTableCell className="pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleOpenDetail(
                                                            booking,
                                                        )
                                                    }
                                                    title="View Booking Details"
                                                    className="flex size-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                                                >
                                                    <Eye className="size-3.5" />
                                                </button>

                                                {booking.status ===
                                                    'completed' ||
                                                booking.status ===
                                                    'cancelled' ? (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        disabled
                                                        title="No actions available for this booking"
                                                        className="size-8 cursor-not-allowed rounded-xl text-slate-300 opacity-40 hover:bg-transparent dark:text-slate-600"
                                                    >
                                                        <MoreVertical className="size-4" />
                                                    </Button>
                                                ) : (
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger
                                                            asChild
                                                        >
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-8 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                                            >
                                                                <MoreVertical className="size-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent
                                                            align="end"
                                                            className="w-48 rounded-2xl"
                                                        >
                                                            <DropdownMenuLabel className="text-xs">
                                                                Booking Actions
                                                            </DropdownMenuLabel>
                                                            <DropdownMenuSeparator />
                                                            {!booking.is_self_service &&
                                                                booking.service_mode !==
                                                                    'self_service' && (
                                                                    <DropdownMenuItem
                                                                        onClick={() =>
                                                                            handleOpenAssign(
                                                                                booking,
                                                                            )
                                                                        }
                                                                        className="cursor-pointer text-xs font-semibold"
                                                                    >
                                                                        <UserCheck className="mr-2 size-3.5 text-[#01B5E5]" />
                                                                        Assign
                                                                        Staff /
                                                                        Bay
                                                                    </DropdownMenuItem>
                                                                )}
                                                            {!booking.is_self_service &&
                                                                booking.service_mode !==
                                                                    'self_service' && (
                                                                    <DropdownMenuSeparator />
                                                                )}
                                                            {booking.status ===
                                                            'pending' ? (
                                                                <DropdownMenuItem
                                                                    onClick={() =>
                                                                        handleCancelBooking(
                                                                            booking.id,
                                                                        )
                                                                    }
                                                                    className="cursor-pointer text-xs font-semibold text-rose-600 focus:text-rose-600"
                                                                >
                                                                    <Trash2 className="mr-2 size-3.5" />
                                                                    Cancel
                                                                    Booking
                                                                </DropdownMenuItem>
                                                            ) : (
                                                                <DropdownMenuItem
                                                                    disabled
                                                                    title="Cannot cancel booking once assigned or in progress"
                                                                    className="cursor-not-allowed text-xs font-semibold text-slate-400 opacity-40 focus:bg-transparent"
                                                                >
                                                                    <Trash2 className="mr-2 size-3.5" />
                                                                    Cancel
                                                                    Booking
                                                                </DropdownMenuItem>
                                                            )}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                )}
                                            </div>
                                        </DataTableCell>
                                    </DataTableRow>
                                ))
                            )}
                        </DataTableBody>
                    </DataTable>

                    {/* Pagination */}
                    {paginationLinks.length > 3 && (
                        <div className="border-t border-slate-100 p-4 dark:border-slate-800">
                            <Pagination
                                links={paginationLinks}
                                total={
                                    bookings.meta?.total ?? bookings.total ?? 0
                                }
                                from={bookings.meta?.from ?? bookings.from ?? 0}
                                to={bookings.meta?.to ?? bookings.to ?? 0}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            <NewBookingModal
                open={isNewBookingOpen}
                onOpenChange={setIsNewBookingOpen}
                staff={staff}
                customers={customers}
                machines={machineList}
                availableSupplies={available_supplies}
                preselectedMachineId={preselectedMachineId}
            />

            <AssignModal
                booking={selectedBooking}
                open={isAssignOpen}
                onOpenChange={setIsAssignOpen}
                staff={staff}
                machines={machineList}
            />

            <BookingDetailModal
                booking={selectedBooking}
                open={isDetailOpen}
                onOpenChange={setIsDetailOpen}
                onOpenAssign={handleOpenAssign}
            />
        </>
    );
}
