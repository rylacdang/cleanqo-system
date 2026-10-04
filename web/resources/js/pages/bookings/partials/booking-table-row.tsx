import { useOperation } from '@/hooks/use-operation';
import {
    Clock,
    Cpu,
    Eye,
    History,
    MoreVertical,
    Plus,
    Trash2,
    UserCheck,
    Waves,
    Wind,
    Zap,
} from 'lucide-react';
import { DataTableCell, DataTableRow } from '@/components/data-table';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { BookingItem } from '@/types/booking';
import {
    getQueuePriorityLabel,
    isWaitingForMachine,
} from '@/lib/booking-machines';

interface BookingTableRowProps {
    booking: BookingItem;
    onOpenDetail: (
        booking: BookingItem,
        initialTab?: 'details' | 'audit',
    ) => void;
    onOpenAssign: (booking: BookingItem) => void;
    onCancelBooking: (bookingId: number) => void;
}

const getInitials = (name: string) => {
    return name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
};

export default function BookingTableRow({
    booking,
    onOpenDetail,
    onOpenAssign,
    onCancelBooking,
}: BookingTableRowProps) {
    const operation = useOperation();
    const priorityLabel = getQueuePriorityLabel(booking);
    return (
        <DataTableRow key={booking.id}>
            {/* Booking Ref */}
            <DataTableCell className="py-2.5 pl-4 whitespace-nowrap sm:py-3 sm:pl-6">
                <button
                    type="button"
                    onClick={() => onOpenDetail(booking)}
                    className="text-left text-xs font-bold whitespace-nowrap text-slate-900 transition-colors hover:text-[#01B5E5] dark:text-white dark:hover:text-[#01B5E5]"
                >
                    {booking.booking_code}
                </button>
                <div className="text-[11px] font-normal whitespace-nowrap text-slate-400">
                    {booking.created_at_formatted}
                </div>
                {priorityLabel && (
                    <span className="mt-1 inline-flex rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300">
                        {priorityLabel}
                    </span>
                )}
            </DataTableCell>

            {/* Customer */}
            <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                <div className="flex items-center gap-2 whitespace-nowrap sm:gap-2.5">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-[#01B5E5] text-[10px] font-bold text-white shadow-2xs">
                        {getInitials(booking.customer_name)}
                    </div>
                    <div>
                        <div className="text-xs font-bold whitespace-nowrap text-slate-900 dark:text-white">
                            {booking.customer_name}
                        </div>
                        {booking.customer_phone && (
                            <div className="text-[11px] font-normal whitespace-nowrap text-slate-400">
                                {booking.customer_phone}
                            </div>
                        )}
                    </div>
                </div>
            </DataTableCell>

            {/* Service & Weight */}
            <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${booking.service_type_badge}`}
                    >
                        {booking.service_type_short}
                    </span>
                    {booking.is_self_service ||
                    booking.service_mode === 'self_service' ? (
                        <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-1.5 py-0.5 text-[9.5px] font-semibold whitespace-nowrap text-purple-700 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                            Self-Service
                        </span>
                    ) : (
                        <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[9.5px] font-semibold whitespace-nowrap text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300">
                            Drop-off
                        </span>
                    )}
                </div>
                <div className="mt-0.5 text-[11px] font-medium whitespace-nowrap text-slate-500 dark:text-slate-400">
                    {booking.weight_kg == null || booking.loads_count == null
                        ? 'Pending after weighing'
                        : `${booking.weight_kg} kg (${booking.loads_count} Load${booking.loads_count === 1 ? '' : 's'})`}
                </div>
            </DataTableCell>

            {/* Turnaround Schedule */}
            <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                {booking.intake_status === 'awaiting_intake' ? (
                    <span className="text-xs text-slate-500">
                        Pending after weighing
                    </span>
                ) : booking.service_type !== 'wash_and_dry_and_fold' ? (
                    <div className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-[#01B5E5] sm:gap-1.5 dark:bg-sky-950/60 dark:text-sky-300">
                        <Zap className="size-3 shrink-0" />
                        <span>
                            Immediate (
                            {booking.estimated_pickup_formatted || 'In-Store'})
                        </span>
                    </div>
                ) : (
                    <div className="whitespace-nowrap">
                        <div className="flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-slate-800 dark:text-slate-200">
                            <Clock className="size-3 shrink-0 text-[#01B5E5]" />
                            <span>{booking.estimated_pickup_formatted}</span>
                        </div>
                        <span className="text-[11px] font-normal whitespace-nowrap text-slate-400">
                            Drop-off schedule
                        </span>
                    </div>
                )}
            </DataTableCell>

            {/* Machine Bay */}
            <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                {booking.assigned_washer ||
                booking.assigned_dryer ||
                booking.assigned_machine ? (
                    <div className="flex flex-wrap items-center gap-1">
                        {booking.assigned_washer && (
                            <span
                                className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap text-[#01B5E5] dark:bg-sky-950/40"
                                title={`Washer ${booking.assigned_washer.code} (Bay ${booking.assigned_washer.stack_bay ?? ''})`}
                            >
                                <Waves className="size-2.5 shrink-0" />
                                {booking.assigned_washer.code}
                            </span>
                        )}
                        {booking.assigned_dryer && (
                            <span
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                                title={`Dryer ${booking.assigned_dryer.code} (Bay ${booking.assigned_dryer.stack_bay ?? ''})`}
                            >
                                <Wind className="size-2.5 shrink-0" />
                                {booking.assigned_dryer.code}
                            </span>
                        )}
                        {!booking.assigned_dryer &&
                            (booking.service_type === 'wash_and_dry' ||
                                booking.service_type ===
                                    'wash_and_dry_and_fold') &&
                            isWaitingForMachine(booking) && (
                                <span
                                    className="inline-flex items-center gap-1 rounded-lg border border-dashed border-amber-300 bg-amber-50/50 px-1.5 py-0.5 text-[9.5px] font-semibold whitespace-nowrap text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                                    title="Dryer will be assigned automatically when available"
                                >
                                    <Wind className="size-2.5 shrink-0" />
                                    Dryer Queued
                                </span>
                            )}
                        {!booking.assigned_washer &&
                            booking.service_type !== 'dry' &&
                            isWaitingForMachine(booking) && (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                                    <Waves className="size-2.5 shrink-0" />
                                    Washer Queued
                                </span>
                            )}
                        {!booking.assigned_washer &&
                            !booking.assigned_dryer &&
                            booking.assigned_machine && (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-[#01B5E5] dark:bg-sky-950/40">
                                    <Cpu className="size-3 shrink-0" />
                                    {booking.assigned_machine.code}
                                </span>
                            )}
                    </div>
                ) : (
                    <span className="inline-block rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                        Pending Slot
                    </span>
                )}
            </DataTableCell>

            {/* Staff Handler */}
            <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                {booking.intake_status === 'awaiting_intake' ? (
                    <span className="text-xs text-slate-500">
                        Awaiting intake
                    </span>
                ) : booking.is_self_service ||
                  booking.service_mode === 'self_service' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-purple-700 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                        <span className="size-1.5 shrink-0 rounded-full bg-purple-500" />
                        <span>Self-Service</span>
                    </span>
                ) : booking.assigned_staff ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 dark:text-slate-300">
                        <UserCheck className="size-3.5 shrink-0 text-emerald-500" />
                        <span>{booking.assigned_staff.name}</span>
                    </div>
                ) : booking.status === 'completed' ? (
                    <span className="text-xs font-medium whitespace-nowrap text-slate-400">
                        —
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={() => onOpenAssign(booking)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/50 px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-[#01B5E5] hover:bg-sky-100/80 dark:border-sky-900/60 dark:bg-sky-950/30"
                    >
                        <Plus className="size-3 shrink-0" />
                        <span>Assign Staff</span>
                    </button>
                )}
            </DataTableCell>

            {/* Status */}
            <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap ${booking.status_badge}`}
                >
                    {booking.intake_status === 'awaiting_intake' &&
                    booking.status === 'pending'
                        ? 'Awaiting weighing'
                        : booking.status_label}
                </span>
            </DataTableCell>

            {/* Total */}
            <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                <div className="text-xs font-bold whitespace-nowrap text-slate-900 dark:text-white">
                    {booking.total_amount == null
                        ? 'Pending after weighing'
                        : `₱${booking.total_amount.toFixed(2)}`}
                </div>
                <div
                    className={`text-[9.5px] font-semibold tracking-wider whitespace-nowrap uppercase ${
                        booking.payment_status === 'paid'
                            ? 'text-emerald-600'
                            : 'text-slate-400'
                    }`}
                >
                    {booking.payment_status}
                </div>
            </DataTableCell>

            {/* Actions */}
            <DataTableCell className="py-2.5 pr-4 text-right whitespace-nowrap sm:py-3 sm:pr-6">
                <div className="flex items-center justify-end gap-1 whitespace-nowrap sm:gap-1.5">
                    <button
                        type="button"
                        onClick={() => onOpenDetail(booking)}
                        title="View Booking Details"
                        className="flex size-7 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] sm:size-8 dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                    >
                        <Eye className="size-3.5" />
                    </button>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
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
                            <DropdownMenuItem
                                onClick={() => onOpenDetail(booking, 'audit')}
                                className="cursor-pointer text-xs font-semibold"
                            >
                                <History className="mr-2 size-3.5 text-[#01B5E5]" />
                                View Audit Trail
                            </DropdownMenuItem>
                            {booking.intake_status === 'confirmed' &&
                                !booking.is_self_service &&
                                booking.service_mode !== 'self_service' &&
                                booking.status !== 'completed' &&
                                booking.status !== 'cancelled' && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={() =>
                                                onOpenAssign(booking)
                                            }
                                            className="cursor-pointer text-xs font-semibold"
                                        >
                                            <UserCheck className="mr-2 size-3.5 text-[#01B5E5]" />
                                            Assign Staff / Bay
                                        </DropdownMenuItem>
                                    </>
                                )}
                            {booking.status === 'pending' && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        disabled={!operation?.is_open}
                                        onClick={() =>
                                            onCancelBooking(booking.id)
                                        }
                                        className="cursor-pointer text-xs font-semibold text-rose-600 focus:text-rose-600"
                                    >
                                        <Trash2 className="mr-2 size-3.5" />
                                        Cancel Booking
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </DataTableCell>
        </DataTableRow>
    );
}
