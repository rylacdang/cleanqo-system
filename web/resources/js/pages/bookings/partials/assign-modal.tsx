import { useForm } from '@inertiajs/react';
import { Cpu, UserCheck } from 'lucide-react';
import { useEffect } from 'react';
import { assign } from '@/routes/bookings';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { StaffOption, MachineOption } from './new-booking-modal';

export interface BookingSupplyLineItem {
    id: number;
    supply_id: number;
    supply_name: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
}

export interface BookingItem {
    id: number;
    booking_code: string;
    customer_name: string;
    customer_phone?: string;
    assigned_staff_id?: number | null;
    assigned_staff?: { id: number; name: string; email: string } | null;
    assigned_machine_id?: number | null;
    assigned_machine?: {
        id: number;
        name: string;
        code: string;
        status: string;
    } | null;
    service_mode?: 'drop_off' | 'self_service';
    service_mode_label?: string;
    is_drop_off?: boolean;
    is_self_service?: boolean;
    service_type: string;
    service_type_label: string;
    service_type_short: string;
    service_type_badge: string;
    slot_status: string;
    slot_status_label: string;
    slot_status_badge: string;
    status: string;
    status_label: string;
    status_badge: string;
    can_cancel?: boolean;
    weight_kg: number;
    loads_count: number;
    price_per_load: number;
    total_amount: number;
    payment_status: string;
    payment_method: string;
    dropped_off_at?: string;
    dropped_off_formatted?: string;
    estimated_pickup_at?: string;
    estimated_pickup_formatted?: string;
    estimated_pickup_human?: string;
    completed_at?: string;
    completed_formatted?: string;
    claimed_at?: string;
    special_notes?: string;
    items?: BookingSupplyLineItem[];
    supplies_total?: number;
    created_at?: string;
    created_at_formatted?: string;
}

interface AssignModalProps {
    booking: BookingItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    staff: StaffOption[];
    machines: MachineOption[];
}

export default function AssignModal({
    booking,
    open,
    onOpenChange,
    staff,
    machines,
}: AssignModalProps) {
    const form = useForm({
        assigned_staff_id: '' as string | number,
        assigned_machine_id: '' as string | number,
    });

    useEffect(() => {
        if (booking) {
            form.setData({
                assigned_staff_id: booking.assigned_staff_id
                    ? String(booking.assigned_staff_id)
                    : '',
                assigned_machine_id: booking.assigned_machine_id
                    ? String(booking.assigned_machine_id)
                    : '',
            });
        }
    }, [booking]);

    if (!booking) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(assign.put(booking.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
            },
        });
    };

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            title={`Assign Staff & Machine Slot — ${booking.booking_code}`}
            description={`Allocate an on-duty staff member and available machine bay for ${booking.customer_name}'s laundry.`}
            maxWidth="lg"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Summary Info */}
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-500 dark:text-slate-400">
                            Service Type:
                        </span>
                        <span className="font-extrabold text-slate-900 dark:text-white">
                            {booking.service_type_label}
                        </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                        <span className="font-bold text-slate-500 dark:text-slate-400">
                            Weight & Loads:
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                            {booking.weight_kg} kg ({booking.loads_count}{' '}
                            Load(s)) — ₱{booking.total_amount.toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* Staff Selector */}
                <div>
                    <Label
                        htmlFor="assign_staff"
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        <UserCheck className="size-3.5 text-[#01B5E5]" />
                        <span>Assign On-Duty Staff</span>
                    </Label>
                    <select
                        id="assign_staff"
                        value={form.data.assigned_staff_id}
                        onChange={(e) =>
                            form.setData('assigned_staff_id', e.target.value)
                        }
                        className="mt-1 block h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-xs font-medium focus:border-[#01B5E5] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                        <option value="">No Staff Assigned</option>
                        {staff.map((staffMember) => (
                            <option key={staffMember.id} value={staffMember.id}>
                                {staffMember.name} ({staffMember.email})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Machine Slot Selector */}
                <div>
                    <Label
                        htmlFor="assign_mach"
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        <Cpu className="size-3.5 text-[#01B5E5]" />
                        <span>Allocate Machine Bay</span>
                    </Label>
                    <select
                        id="assign_mach"
                        value={form.data.assigned_machine_id}
                        onChange={(e) =>
                            form.setData('assigned_machine_id', e.target.value)
                        }
                        className="mt-1 block h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-xs font-medium focus:border-[#01B5E5] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                        <option value="">
                            No Machine Slot Allocated (Queue)
                        </option>
                        {machines.map((m) => (
                            <option
                                key={m.id}
                                value={m.id}
                                disabled={
                                    m.status !== 'available' &&
                                    String(m.id) !==
                                        String(form.data.assigned_machine_id)
                                }
                            >
                                {m.code} ({m.name}) —{' '}
                                {m.status === 'available'
                                    ? 'Available'
                                    : `In Use (${m.status})`}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 pt-3">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="h-10 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#0196be] disabled:opacity-50"
                    >
                        {form.processing && (
                            <Spinner className="size-3.5 text-white" />
                        )}
                        <span>Save Assignment</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}
