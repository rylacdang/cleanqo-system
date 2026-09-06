import { Clock, Cpu, Package, Scale, UserCheck } from 'lucide-react';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import type { BookingItem } from './assign-modal';

interface BookingDetailModalProps {
    booking: BookingItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onOpenAssign: (booking: BookingItem) => void;
    onOpenStatus: (booking: BookingItem) => void;
    onStartCycle?: (booking: BookingItem) => void;
}

export default function BookingDetailModal({
    booking,
    open,
    onOpenChange,
    onOpenAssign,
    onOpenStatus,
}: BookingDetailModalProps) {
    if (!booking) return null;

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            title={`Booking Details — ${booking.booking_code}`}
            description="Comprehensive operational details, laundry specifications, and schedule timeline."
            maxWidth="2xl"
        >
            <div className="space-y-5">
                {/* Header Status Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <div>
                        <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                            Customer
                        </span>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {booking.customer_name}
                        </div>
                        {booking.customer_phone && (
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                {booking.customer_phone}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {booking.is_self_service ||
                        booking.service_mode === 'self_service' ? (
                            <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-extrabold text-purple-700 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                                Self-Service (DIY)
                            </span>
                        ) : (
                            <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300">
                                Drop-off
                            </span>
                        )}
                        <span
                            className={`rounded-full border px-3 py-1 text-xs font-extrabold ${booking.service_type_badge}`}
                        >
                            {booking.service_type_label}
                        </span>
                        <span
                            className={`rounded-full border px-3 py-1 text-xs font-extrabold ${booking.status_badge}`}
                        >
                            {booking.status_label}
                        </span>
                    </div>
                </div>

                {/* Grid Info Details */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* Weight & Financials */}
                    <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-400 uppercase">
                            <Scale className="size-3.5 text-[#01B5E5]" />
                            <span>Laundry Specifications</span>
                        </span>
                        <div className="mt-2 space-y-1.5 text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-500">
                                    Total Weight:
                                </span>
                                <span className="font-extrabold text-slate-900 dark:text-white">
                                    {booking.weight_kg} kg
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">
                                    Loads Count:
                                </span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                    {booking.loads_count} Load(s)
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
                            booking.supplies_total > 0 ? (
                                <>
                                    <div className="flex justify-between text-slate-500">
                                        <span>Laundry Service:</span>
                                        <span className="font-bold text-slate-700 dark:text-slate-300">
                                            ₱
                                            {(
                                                booking.loads_count *
                                                booking.price_per_load
                                            ).toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-slate-500">
                                        <span>Add-on Supplies:</span>
                                        <span className="font-bold text-[#01B5E5]">
                                            +₱
                                            {booking.supplies_total.toFixed(2)}
                                        </span>
                                    </div>
                                </>
                            ) : null}
                            <div className="flex justify-between border-t border-slate-100 pt-1.5 dark:border-slate-800">
                                <span className="font-bold text-slate-700 dark:text-slate-300">
                                    Total Bill:
                                </span>
                                <span className="font-black text-[#01B5E5]">
                                    ₱{booking.total_amount.toFixed(2)} (
                                    {booking.payment_status.toUpperCase()})
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Machine & Staff Allocations */}
                    <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-400 uppercase">
                            <Cpu className="size-3.5 text-[#01B5E5]" />
                            <span>Allocated Resources</span>
                        </span>
                        <div className="mt-2 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Machine Bay:
                                </span>
                                <span className="font-extrabold text-slate-900 dark:text-white">
                                    {booking.assigned_machine ? (
                                        <span className="text-sky-600 dark:text-sky-400">
                                            {booking.assigned_machine.code} (
                                            {booking.assigned_machine.name})
                                        </span>
                                    ) : (
                                        <span className="text-amber-600">
                                            Pending Queue
                                        </span>
                                    )}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Staff Handler:
                                </span>
                                <span className="font-extrabold text-slate-900 dark:text-white">
                                    {booking.is_self_service ||
                                    booking.service_mode === 'self_service' ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-700 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                                            <span className="size-1.5 rounded-full bg-purple-500" />
                                            <span>
                                                Self-Service (Customer DIY)
                                            </span>
                                        </span>
                                    ) : booking.assigned_staff ? (
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                            {booking.assigned_staff.name}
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
                    <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-400 uppercase">
                                <Package className="size-3.5 text-[#01B5E5]" />
                                <span>Add-on Detergents & Supplies</span>
                            </span>
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-[#01B5E5] dark:bg-sky-950/40">
                                {booking.items.length} item
                                {booking.items.length > 1 ? 's' : ''}
                            </span>
                        </div>
                        <div className="mt-2 divide-y divide-slate-100 text-xs dark:divide-slate-800/60">
                            {booking.items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center justify-between py-1.5 first:pt-0 last:pb-0"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-800 dark:text-slate-200">
                                            {item.supply_name}
                                        </span>
                                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                            x{item.quantity}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[11px] text-slate-400">
                                            ₱{item.unit_price.toFixed(2)} each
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
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                    <span className="flex items-center gap-1.5 font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                        <Clock className="size-3.5 text-[#01B5E5]" />
                        <span>Turnaround Schedule</span>
                    </span>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div>
                            <div className="text-[11px] text-slate-400">
                                Intake / Dropped Off
                            </div>
                            <div className="font-bold text-slate-900 dark:text-white">
                                {booking.dropped_off_formatted ||
                                    booking.created_at_formatted}
                            </div>
                        </div>
                        <div>
                            <div className="text-[11px] text-slate-400">
                                Promised Ready Time
                            </div>
                            <div className="font-black text-[#01B5E5]">
                                {booking.estimated_pickup_formatted ||
                                    'Immediate'}
                            </div>
                        </div>
                        <div>
                            <div className="text-[11px] text-slate-400">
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
                    <div className="rounded-2xl border border-amber-200/60 bg-amber-50/50 p-3.5 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                        <span className="font-bold">Special Instructions:</span>
                        <p className="mt-0.5">{booking.special_notes}</p>
                    </div>
                )}

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                        {booking.status !== 'completed' &&
                            !booking.is_self_service &&
                            booking.service_mode !== 'self_service' && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        onOpenChange(false);
                                        onOpenAssign(booking);
                                    }}
                                    className="h-9 rounded-xl text-xs font-bold"
                                >
                                    <UserCheck className="mr-1 size-3.5 text-[#01B5E5]" />
                                    <span>Assign Staff / Bay</span>
                                </Button>
                            )}
                        {booking.status !== 'completed' && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    onOpenChange(false);
                                    onOpenStatus(booking);
                                }}
                                className="h-9 rounded-xl text-xs font-bold"
                            >
                                <span>Change Status</span>
                            </Button>
                        )}
                    </div>

                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="h-9 rounded-xl text-xs font-bold text-slate-600"
                    >
                        Close
                    </Button>
                </div>
            </div>
        </BaseModal>
    );
}
