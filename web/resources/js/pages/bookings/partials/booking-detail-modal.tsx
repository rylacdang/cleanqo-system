import { useOperationGuard } from '@/hooks/use-operation-guard';
import PickupReview from '@/components/pickup-review';
import {
    ArrowRight,
    Calendar,
    Clock,
    Cpu,
    History,
    Package,
    Scale,
    User,
    UserCheck,
    Waves,
    Wind,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import {
    getQueuePriorityLabel,
    isWaitingForMachine,
} from '@/lib/booking-machines';
import type { BookingItem } from '@/types/booking';

interface BookingDetailModalProps {
    booking: BookingItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onOpenAssign: (booking: BookingItem) => void;
    onStartCycle?: (booking: BookingItem) => void;
    initialTab?: 'details' | 'audit';
}

export default function BookingDetailModal({
    booking,
    open,
    onOpenChange,
    onOpenAssign,
    initialTab = 'details',
}: BookingDetailModalProps) {
    const ensureOperationOpen = useOperationGuard();
    const [activeTab, setActiveTab] = useState<'details' | 'audit'>('details');

    useEffect(() => {
        if (open) {
            setActiveTab(initialTab);
        }
    }, [open, initialTab, booking?.id]);

    if (!booking) return null;

    const histories = booking.status_history ?? [];
    const priorityLabel = getQueuePriorityLabel(booking);

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            title={`Booking Details — ${booking.booking_code}`}
            description="Comprehensive operational details, laundry specifications, and lifecycle audit trail."
            maxWidth="2xl"
        >
            {booking && <PickupReview booking={booking} />}
            <div className="space-y-4">
                {/* Header Status Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:gap-3 sm:rounded-2xl sm:p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <div>
                        <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-[11px]">
                            Customer
                        </span>
                        <div className="text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                            {booking.customer_name}
                        </div>
                        {booking.customer_phone && (
                            <div className="text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                                {booking.customer_phone}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        {priorityLabel && (
                            <span
                                title="Priority applies to available machines; existing cycles and reservations are preserved."
                                className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-sky-700 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300"
                            >
                                {priorityLabel}
                            </span>
                        )}
                        {booking.is_self_service ||
                        booking.service_mode === 'self_service' ? (
                            <span className="rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-700 sm:px-2.5 sm:py-1 sm:text-xs dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                                Self-Service (DIY)
                            </span>
                        ) : (
                            <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-sky-700 sm:px-2.5 sm:py-1 sm:text-xs dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300">
                                Drop-off
                            </span>
                        )}
                        <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold sm:px-2.5 sm:py-1 sm:text-xs ${booking.service_type_badge}`}
                        >
                            {booking.service_type_label}
                        </span>
                        <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold sm:px-2.5 sm:py-1 sm:text-xs ${booking.status_badge}`}
                        >
                            {booking.intake_status === 'awaiting_intake' &&
                            booking.status === 'pending'
                                ? 'Awaiting weighing'
                                : booking.status_label}
                        </span>
                    </div>
                </div>

                {/* Tab Switcher */}
                <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
                    <button
                        type="button"
                        onClick={() => setActiveTab('details')}
                        className={`flex-1 rounded-lg py-1.5 text-center text-xs font-bold transition-all ${
                            activeTab === 'details'
                                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        Overview & Specifications
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('audit')}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-center text-xs font-bold transition-all ${
                            activeTab === 'audit'
                                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        <History className="size-3.5" />
                        <span>Audit Trail</span>
                        {histories.length > 0 && (
                            <span
                                className={`py-0.2 rounded-full px-1.5 text-[10px] font-black ${
                                    activeTab === 'audit'
                                        ? 'bg-[#01B5E5] text-white'
                                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                }`}
                            >
                                {histories.length}
                            </span>
                        )}
                    </button>
                </div>

                {/* Tab Content: Overview & Specifications */}
                {activeTab === 'details' && (
                    <div className="space-y-4">
                        {/* Grid Info Details */}
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                            {/* Weight & Financials */}
                            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-xs sm:rounded-2xl sm:p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
                                    <Scale className="size-3.5 text-[#01B5E5]" />
                                    <span>Laundry Specifications</span>
                                </span>
                                <div className="mt-2 space-y-1.5 text-[11px] sm:text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">
                                            Total Weight:
                                        </span>
                                        <span className="font-extrabold text-slate-900 dark:text-white">
                                            {booking.weight_kg == null
                                                ? 'Pending after weighing'
                                                : `${booking.weight_kg} kg`}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">
                                            Loads Count:
                                        </span>
                                        <span className="font-bold text-slate-900 dark:text-white">
                                            {booking.loads_count == null
                                                ? 'Pending'
                                                : `${booking.loads_count} Load(s)`}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">
                                            Rate per Load:
                                        </span>
                                        <span className="font-bold text-slate-900 dark:text-white">
                                            ₱{booking.price_per_load.toFixed(2)}
                                        </span>
                                    </div>
                                    {booking.supplies_total &&
                                    booking.supplies_total > 0 &&
                                    booking.intake_status === 'confirmed' ? (
                                        <>
                                            <div className="flex justify-between text-slate-500">
                                                <span>Laundry Service:</span>
                                                <span className="font-bold text-slate-700 dark:text-slate-300">
                                                    ₱
                                                    {(
                                                        (booking.loads_count ??
                                                            0) *
                                                        booking.price_per_load
                                                    ).toFixed(2)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between text-slate-500">
                                                <span>Add-on Supplies:</span>
                                                <span className="font-bold text-[#01B5E5]">
                                                    +₱
                                                    {booking.supplies_total.toFixed(
                                                        2,
                                                    )}
                                                </span>
                                            </div>
                                        </>
                                    ) : null}
                                    <div className="flex justify-between border-t border-slate-100 pt-1.5 dark:border-slate-800">
                                        <span className="font-bold text-slate-700 dark:text-slate-300">
                                            Total Bill:
                                        </span>
                                        <span className="font-black text-[#01B5E5]">
                                            {booking.total_amount == null
                                                ? 'Pending after weighing'
                                                : `₱${booking.total_amount.toFixed(2)}`}{' '}
                                            (
                                            {booking.payment_status.toUpperCase()}
                                            )
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Machine & Staff Allocations */}
                            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-xs sm:rounded-2xl sm:p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
                                    <Cpu className="size-3.5 text-[#01B5E5]" />
                                    <span>Allocated Resources</span>
                                </span>
                                <div className="mt-2 space-y-1.5 text-[11px] sm:text-xs">
                                    {/* Assigned Washer */}
                                    <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-1 text-slate-500">
                                            <Waves className="size-3 text-sky-500" />
                                            <span>Assigned Washer:</span>
                                        </span>
                                        <span className="font-extrabold text-slate-900 dark:text-white">
                                            {booking.assigned_washer ? (
                                                <span className="text-sky-600 dark:text-sky-400">
                                                    {
                                                        booking.assigned_washer
                                                            .code
                                                    }{' '}
                                                    (
                                                    {
                                                        booking.assigned_washer
                                                            .name
                                                    }
                                                    {booking.assigned_washer
                                                        .stack_bay
                                                        ? ` • Bay ${booking.assigned_washer.stack_bay}`
                                                        : ''}
                                                    )
                                                </span>
                                            ) : (
                                                <span className="font-normal text-slate-400">
                                                    {booking.service_type ===
                                                    'dry'
                                                        ? 'Not required'
                                                        : isWaitingForMachine(
                                                                booking,
                                                            )
                                                          ? 'Queued for washer'
                                                          : 'Not Assigned'}
                                                </span>
                                            )}
                                        </span>
                                    </div>

                                    {/* Assigned Dryer */}
                                    <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-1 text-slate-500">
                                            <Wind className="size-3 text-amber-500" />
                                            <span>Assigned Dryer:</span>
                                        </span>
                                        <span className="font-extrabold text-slate-900 dark:text-white">
                                            {booking.assigned_dryer ? (
                                                <span className="text-amber-600 dark:text-amber-400">
                                                    {
                                                        booking.assigned_dryer
                                                            .code
                                                    }{' '}
                                                    (
                                                    {
                                                        booking.assigned_dryer
                                                            .name
                                                    }
                                                    {booking.assigned_dryer
                                                        .stack_bay
                                                        ? ` • Bay ${booking.assigned_dryer.stack_bay}`
                                                        : ''}
                                                    )
                                                </span>
                                            ) : (
                                                <span className="font-normal text-slate-400">
                                                    {booking.service_type ===
                                                    'wash'
                                                        ? 'Not required'
                                                        : isWaitingForMachine(
                                                                booking,
                                                            )
                                                          ? 'Queued for dryer'
                                                          : 'Not Assigned'}
                                                </span>
                                            )}
                                        </span>
                                    </div>

                                    {/* Fallback Legacy Bay if neither washer nor dryer assigned but assigned_machine exists */}
                                    {!booking.assigned_washer &&
                                    !booking.assigned_dryer &&
                                    booking.assigned_machine ? (
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500">
                                                Machine Bay:
                                            </span>
                                            <span className="font-extrabold text-slate-900 dark:text-white">
                                                <span className="text-sky-600 dark:text-sky-400">
                                                    {
                                                        booking.assigned_machine
                                                            .code
                                                    }{' '}
                                                    (
                                                    {
                                                        booking.assigned_machine
                                                            .name
                                                    }
                                                    )
                                                </span>
                                            </span>
                                        </div>
                                    ) : null}

                                    {!booking.assigned_washer &&
                                    !booking.assigned_dryer &&
                                    !booking.assigned_machine ? (
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500">
                                                Machine Slot:
                                            </span>
                                            <span className="font-extrabold text-amber-600">
                                                {booking.intake_status ===
                                                'awaiting_intake'
                                                    ? 'After weighing'
                                                    : 'Pending Queue'}
                                            </span>
                                        </div>
                                    ) : null}
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">
                                            Staff Handler:
                                        </span>
                                        <span className="font-extrabold text-slate-900 dark:text-white">
                                            {booking.is_self_service ||
                                            booking.service_mode ===
                                                'self_service' ? (
                                                <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-700 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                                                    <span className="size-1.5 rounded-full bg-purple-500" />
                                                    <span>
                                                        Self-Service (Customer
                                                        DIY)
                                                    </span>
                                                </span>
                                            ) : booking.assigned_staff ? (
                                                <span className="text-emerald-600 dark:text-emerald-400">
                                                    {
                                                        booking.assigned_staff
                                                            .name
                                                    }
                                                </span>
                                            ) : (
                                                <span className="text-amber-600">
                                                    Unassigned
                                                </span>
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">
                                            Slot Status:
                                        </span>
                                        <span
                                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${booking.slot_status_badge}`}
                                        >
                                            {booking.slot_status_label}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Add-on Detergents & Supplies List */}
                        {booking.items && booking.items.length > 0 && (
                            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-xs sm:rounded-2xl sm:p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                                    <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
                                        <Package className="size-3.5 text-[#01B5E5]" />
                                        <span>
                                            Add-on Detergents & Supplies
                                        </span>
                                    </span>
                                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-[#01B5E5] dark:bg-sky-950/40">
                                        {booking.items.length} item
                                        {booking.items.length > 1 ? 's' : ''}
                                    </span>
                                </div>
                                <div className="mt-2 divide-y divide-slate-100 text-[11px] sm:text-xs dark:divide-slate-800/60">
                                    {booking.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between py-1.5 first:pt-0 last:pb-0"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                                    {item.supply_name}
                                                </span>
                                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 sm:text-[10px] dark:bg-slate-800 dark:text-slate-400">
                                                    x{item.quantity}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 sm:gap-3">
                                                <span className="text-[10px] text-slate-400 sm:text-[11px]">
                                                    ₱
                                                    {item.unit_price.toFixed(2)}{' '}
                                                    each
                                                </span>
                                                <span className="font-black text-slate-900 dark:text-white">
                                                    ₱{item.subtotal.toFixed(2)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Turnaround Timeline */}
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-[11px] sm:rounded-2xl sm:p-4 sm:text-xs dark:border-slate-800 dark:bg-slate-800/40">
                            <span className="flex items-center gap-1.5 font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                                <Clock className="size-3.5 text-[#01B5E5]" />
                                <span>Turnaround Schedule</span>
                            </span>
                            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                                <div>
                                    <div className="text-[10px] text-slate-400 sm:text-[11px]">
                                        Intake / Dropped Off
                                    </div>
                                    <div className="font-bold text-slate-900 dark:text-white">
                                        {booking.intake_status ===
                                        'awaiting_intake'
                                            ? 'Pending intake'
                                            : booking.dropped_off_formatted ||
                                              booking.created_at_formatted}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[10px] text-slate-400 sm:text-[11px]">
                                        Promised Ready Time
                                    </div>
                                    <div className="font-black text-[#01B5E5]">
                                        {booking.estimated_pickup_formatted ||
                                            (booking.intake_status ===
                                            'awaiting_intake'
                                                ? 'Pending after weighing'
                                                : 'Not set')}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[10px] text-slate-400 sm:text-[11px]">
                                        Completed / Claimed
                                    </div>
                                    <div className="font-bold text-slate-900 dark:text-white">
                                        {booking.claimed_at
                                            ? 'Claimed'
                                            : booking.completed_formatted ||
                                              'In Progress'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Special Instructions */}
                        {booking.special_notes && (
                            <div className="rounded-xl border border-amber-200/60 bg-amber-50/50 p-3 text-[11px] text-amber-900 sm:rounded-2xl sm:p-3.5 sm:text-xs dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                                <span className="font-bold">
                                    Special Instructions:
                                </span>
                                <p className="mt-0.5">
                                    {booking.special_notes}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Tab Content: Audit Trail */}
                {activeTab === 'audit' && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                            <div className="flex items-center gap-2">
                                <History className="size-4 text-[#01B5E5]" />
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    Activity & Lifecycle Log
                                </span>
                            </div>
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {histories.length} recorded event
                                {histories.length !== 1 ? 's' : ''}
                            </span>
                        </div>

                        {histories.length > 0 ? (
                            <div className="relative pl-6 before:absolute before:top-2 before:bottom-2 before:left-[9px] before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                                {histories.map((entry, idx) => (
                                    <div
                                        key={entry.id || idx}
                                        className="relative pb-4 last:pb-0"
                                    >
                                        {/* Node Bullet */}
                                        <div className="absolute top-1 -left-6 flex size-5 items-center justify-center rounded-full border-2 border-white bg-[#01B5E5] text-white shadow-2xs dark:border-slate-900">
                                            <span className="size-1.5 rounded-full bg-white" />
                                        </div>

                                        {/* Card */}
                                        <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                                            <div className="flex flex-wrap items-center justify-between gap-1">
                                                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                                    {entry.action_label ||
                                                        entry.action}
                                                </span>
                                                <span className="text-[11px] font-medium text-slate-400">
                                                    {entry.created_at_human ||
                                                        entry.created_at_formatted}
                                                </span>
                                            </div>

                                            {/* Transition Pills */}
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                {entry.previous_status_label && (
                                                    <>
                                                        <span
                                                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                                                entry.previous_status_badge ||
                                                                'border-slate-200 bg-slate-100 text-slate-600'
                                                            }`}
                                                        >
                                                            {
                                                                entry.previous_status_label
                                                            }
                                                        </span>
                                                        <ArrowRight className="size-3 text-slate-400" />
                                                    </>
                                                )}
                                                <span
                                                    className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${
                                                        entry.new_status_badge ||
                                                        'border-sky-200 bg-sky-50 text-[#01B5E5]'
                                                    }`}
                                                >
                                                    {entry.new_status_label ||
                                                        entry.new_status}
                                                </span>
                                            </div>

                                            {/* Actor & Exact Date */}
                                            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-50 pt-2 text-[11px] text-slate-500 dark:border-slate-800/60 dark:text-slate-400">
                                                <div className="flex items-center gap-1">
                                                    <User className="size-3 text-slate-400" />
                                                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                                                        {entry.actor?.name
                                                            ? `By ${entry.actor.name}`
                                                            : 'By System / Counter'}
                                                    </span>
                                                </div>
                                                {entry.created_at_formatted && (
                                                    <>
                                                        <span className="text-slate-300 dark:text-slate-700">
                                                            •
                                                        </span>
                                                        <span>
                                                            {
                                                                entry.created_at_formatted
                                                            }
                                                        </span>
                                                    </>
                                                )}
                                            </div>

                                            {/* Attached Notes */}
                                            {entry.notes && (
                                                <div className="mt-2 rounded-lg border border-slate-100 bg-slate-50 p-2 text-xs text-slate-600 italic dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                                                    “{entry.notes}”
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center dark:border-slate-800 dark:bg-slate-900/40">
                                <div className="flex size-10 items-center justify-center rounded-full bg-sky-50 text-[#01B5E5] dark:bg-sky-950/50">
                                    <Calendar className="size-5" />
                                </div>
                                <div className="mt-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                                    Intake Recorded
                                </div>
                                <p className="mt-1 max-w-xs text-[11px] text-slate-400">
                                    Created at{' '}
                                    {booking.created_at_formatted ||
                                        'initial intake'}
                                    . Subsequent status advances and staff
                                    assignments will be tracked here.
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                        {booking.status !== 'completed' &&
                            booking.intake_status === 'confirmed' &&
                            !booking.is_self_service &&
                            booking.service_mode !== 'self_service' && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        if (!ensureOperationOpen()) return;
                                        onOpenChange(false);
                                        onOpenAssign(booking);
                                    }}
                                    className="h-8.5 rounded-xl text-xs font-bold sm:h-9"
                                >
                                    <UserCheck className="mr-1 size-3.5 text-[#01B5E5]" />
                                    <span>Assign Staff / Bay</span>
                                </Button>
                            )}
                    </div>

                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="h-8.5 rounded-xl text-xs font-bold text-slate-600 sm:h-9"
                    >
                        Close
                    </Button>
                </div>
            </div>
        </BaseModal>
    );
}
