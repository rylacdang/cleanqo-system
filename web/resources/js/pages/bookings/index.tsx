import { Head, router, usePoll } from '@inertiajs/react';
import { CalendarCheck, Plus, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
    DataTable,
    DataTableBody,
    DataTableEmpty,
    DataTableHead,
    DataTableHeader,
    DataTableRow,
} from '@/components/data-table';
import Pagination, { type PaginationLink } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useBookingFilters } from '@/hooks/use-booking-filters';
import { destroy } from '@/routes/bookings';
import type {
    BookingItem,
    CustomerOption,
    MachineOption,
    ServiceTypeOption,
    StaffOption,
    StatusOption,
    SupplyOption,
} from '@/types/booking';
import AssignModal from './partials/assign-modal';
import BookingDetailModal from './partials/booking-detail-modal';
import BookingMachineSlots from './partials/booking-machine-slots';
import BookingMetricsCards from './partials/booking-metrics-cards';
import BookingTableRow from './partials/booking-table-row';
import NewBookingModal from './partials/new-booking-modal';

export type {
    BookingItem,
    CustomerOption,
    MachineOption,
    ServiceTypeOption,
    StaffOption,
    StatusOption,
    SupplyOption,
} from '@/types/booking';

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
        assigned?: number;
        in_progress?: number;
        assigned_in_progress: number;
        ready_for_pickup: number;
        completed?: number;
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
    const {
        selectedTab,
        searchInput,
        handleTabChange,
        handleSearchChange,
        handleSearchSubmit,
        handleClearSearch,
    } = useBookingFilters({
        initialStatus: filters?.status,
        initialSearch: filters?.search,
    });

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
    const { start, stop } = usePoll(
        10000,
        { only: ['bookings', 'machines', 'metrics'] },
        { autoStart: false },
    );
    useEffect(() => {
        if (!isNewBookingOpen && !isAssignOpen) start();
        else stop();
        return stop;
    }, [isNewBookingOpen, isAssignOpen, start, stop]);
    const detailBooking =
        bookings.data.find((booking) => booking.id === selectedBooking?.id) ??
        selectedBooking;
    const [detailInitialTab, setDetailInitialTab] = useState<
        'details' | 'audit'
    >('details');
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

    const handleOpenDetail = (
        booking: BookingItem,
        initialTab: 'details' | 'audit' = 'details',
    ) => {
        setSelectedBooking(booking);
        setDetailInitialTab(initialTab);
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
            <Head title="Laundry Bookings & Dispatch" />

            <div className="space-y-6 p-3 sm:p-6 lg:p-8">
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

                    <div className="flex w-full items-center gap-3 sm:w-auto">
                        <Button
                            type="button"
                            onClick={() => {
                                setPreselectedMachineId(null);
                                setIsNewBookingOpen(true);
                            }}
                            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-[#01B5E5] px-4 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md sm:w-auto"
                        >
                            <Plus className="size-4" />
                            <span>New Booking Intake</span>
                        </Button>
                    </div>
                </div>

                {/* Live Machine Bay Availability Bar */}
                <BookingMachineSlots
                    machineList={machineList}
                    availableSlots={availableSlots}
                    onOpenMachineIntake={handleOpenMachineIntake}
                />

                {/* Summary Metric Stats */}
                <BookingMetricsCards metrics={metrics} />

                {/* Unified Table Container */}
                <div className="rounded-3xl border border-slate-100 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    {/* Filter Tabs & Search Header */}
                    <div className="flex flex-col gap-2 border-b border-slate-100 p-3 sm:p-4 dark:border-slate-800">
                        {/* Search Input — top on mobile, right on desktop */}
                        <div className="flex items-center gap-2 sm:hidden">
                            <form
                                onSubmit={handleSearchSubmit}
                                className="relative flex-1"
                            >
                                <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400" />
                                <Input
                                    type="text"
                                    value={searchInput}
                                    onChange={(e) =>
                                        handleSearchChange(e.target.value)
                                    }
                                    placeholder="Search by code, customer, phone..."
                                    className="h-8.5 w-full rounded-xl border-slate-200 bg-slate-50/50 pr-8 pl-8.5 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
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

                        {/* Bottom row: filter pills (mobile) / full row (desktop) */}
                        <div className="flex items-center justify-between gap-3">
                            {/* Status Filter Pills */}
                            <div className="flex min-w-0 flex-1 scrollbar-none items-center gap-1 overflow-x-auto sm:gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => handleTabChange('all')}
                                    className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-1.5 sm:text-xs ${
                                        selectedTab === 'all'
                                            ? 'bg-[#01B5E5] text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    All
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTabChange('pending')}
                                    className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-1.5 sm:text-xs ${
                                        selectedTab === 'pending'
                                            ? 'bg-[#01B5E5] text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    Pending ({metrics.pending_queue})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTabChange('assigned')}
                                    className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-1.5 sm:text-xs ${
                                        selectedTab === 'assigned'
                                            ? 'bg-[#01B5E5] text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    Assigned ({metrics.assigned ?? 0})
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleTabChange('in_progress')
                                    }
                                    className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-1.5 sm:text-xs ${
                                        selectedTab === 'in_progress'
                                            ? 'bg-[#01B5E5] text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    In Progress ({metrics.in_progress ?? 0})
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleTabChange('ready_for_pickup')
                                    }
                                    className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-1.5 sm:text-xs ${
                                        selectedTab === 'ready_for_pickup'
                                            ? 'bg-[#01B5E5] text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    Ready ({metrics.ready_for_pickup})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTabChange('completed')}
                                    className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all sm:rounded-2xl sm:px-3.5 sm:py-1.5 sm:text-xs ${
                                        selectedTab === 'completed'
                                            ? 'bg-[#01B5E5] text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    Done (
                                    {metrics.completed ??
                                        metrics.completed_today ??
                                        0}
                                    )
                                </button>
                            </div>

                            {/* Search — hidden on mobile (shown above), visible on sm+ */}
                            <form
                                onSubmit={handleSearchSubmit}
                                className="relative hidden w-72 shrink-0 sm:block lg:w-80"
                            >
                                <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400" />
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
                    </div>

                    {/* CleanQo DataTable */}
                    <DataTable className="min-w-[860px]">
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-4 text-[10px] whitespace-nowrap sm:pl-6 sm:text-[11px]">
                                    Booking Ref
                                </DataTableHead>
                                <DataTableHead className="text-[10px] whitespace-nowrap sm:text-[11px]">
                                    Customer
                                </DataTableHead>
                                <DataTableHead className="text-[10px] whitespace-nowrap sm:text-[11px]">
                                    Service & Mode
                                </DataTableHead>
                                <DataTableHead className="text-[10px] whitespace-nowrap sm:text-[11px]">
                                    Turnaround Schedule
                                </DataTableHead>
                                <DataTableHead className="text-[10px] whitespace-nowrap sm:text-[11px]">
                                    Machine Bay
                                </DataTableHead>
                                <DataTableHead className="text-[10px] whitespace-nowrap sm:text-[11px]">
                                    Staff Handler
                                </DataTableHead>
                                <DataTableHead className="text-[10px] whitespace-nowrap sm:text-[11px]">
                                    Status
                                </DataTableHead>
                                <DataTableHead className="text-[10px] whitespace-nowrap sm:text-[11px]">
                                    Total
                                </DataTableHead>
                                <DataTableHead className="pr-4 text-right text-[10px] whitespace-nowrap sm:pr-6 sm:text-[11px]">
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
                                    <BookingTableRow
                                        key={booking.id}
                                        booking={booking}
                                        onOpenDetail={handleOpenDetail}
                                        onOpenAssign={handleOpenAssign}
                                        onCancelBooking={handleCancelBooking}
                                    />
                                ))
                            )}
                        </DataTableBody>
                    </DataTable>

                    {/* Pagination */}
                    {paginationLinks.length > 3 && (
                        <Pagination
                            links={paginationLinks}
                            total={bookings.meta?.total ?? bookings.total ?? 0}
                            from={bookings.meta?.from ?? bookings.from ?? 0}
                            to={bookings.meta?.to ?? bookings.to ?? 0}
                            itemLabel="bookings"
                        />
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
                booking={detailBooking}
                open={isDetailOpen}
                onOpenChange={setIsDetailOpen}
                onOpenAssign={handleOpenAssign}
                initialTab={detailInitialTab}
            />
        </>
    );
}
