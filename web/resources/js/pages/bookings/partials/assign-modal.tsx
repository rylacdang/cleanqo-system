import { useOperation } from '@/hooks/use-operation';
import OperationNotice from '@/components/operation-notice';
import { useForm } from '@inertiajs/react';
import { useMemo } from 'react';
import { UserCheck, Waves, Wind } from 'lucide-react';
import { useEffect } from 'react';
import { assign } from '@/routes/bookings';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type {
    BookingItem,
    BookingSupplyLineItem,
    MachineOption,
    StaffOption,
} from '@/types/booking';

export type { BookingItem, BookingSupplyLineItem, MachineOption, StaffOption };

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
    const operation = useOperation();
    const form = useForm({
        assigned_staff_id: '' as string | number,
        assigned_machine_id: '' as string | number,
        assigned_washer_id: '' as string | number,
        assigned_dryer_id: '' as string | number,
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
                assigned_washer_id: booking.assigned_washer_id
                    ? String(booking.assigned_washer_id)
                    : '',
                assigned_dryer_id: booking.assigned_dryer_id
                    ? String(booking.assigned_dryer_id)
                    : '',
            });
        }
    }, [booking]);

    const washers = useMemo(() => {
        return machines.filter(
            (m) => m.type === 'washer' || m.code?.startsWith('W'),
        );
    }, [machines]);

    const dryers = useMemo(() => {
        return machines.filter(
            (m) => m.type === 'dryer' || m.code?.startsWith('D'),
        );
    }, [machines]);

    if (!booking) return null;

    const isDryOnly = booking.service_type === 'dry';
    const isWashOnly = booking.service_type === 'wash';
    const needsWasher = !isDryOnly;
    const needsDryer = !isWashOnly;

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
            title={`Assign Staff & Machine Bay — ${booking.booking_code}`}
            description={`Allocate an on-duty staff member and washer/dryer equipment for ${booking.customer_name}'s laundry.`}
            maxWidth="lg"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <OperationNotice />
                <fieldset disabled={!operation?.is_open} className="space-y-4">
                    {/* Summary Info */}
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-[11px] sm:rounded-2xl sm:p-3.5 sm:text-xs dark:border-slate-800 dark:bg-slate-800/40">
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
                                {booking.weight_kg == null
                                    ? 'Pending after weighing'
                                    : `${booking.weight_kg} kg`}{' '}
                                ({booking.loads_count} Load(s)) —{' '}
                                {booking.total_amount == null
                                    ? 'Pending after weighing'
                                    : `₱${booking.total_amount.toFixed(2)}`}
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
                                form.setData(
                                    'assigned_staff_id',
                                    e.target.value,
                                )
                            }
                            className="mt-1 block h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium focus:border-[#01B5E5] focus:outline-none sm:h-10 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        >
                            <option value="">No Staff Assigned</option>
                            {staff.map((staffMember) => (
                                <option
                                    key={staffMember.id}
                                    value={staffMember.id}
                                >
                                    {staffMember.name} ({staffMember.email})
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Washer Slot Selector (if service requires wash) */}
                    {needsWasher && (
                        <div>
                            <Label
                                htmlFor="assign_washer"
                                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                            >
                                <Waves className="size-3.5 text-sky-500" />
                                <span>Allocate Commercial Washer</span>
                            </Label>
                            <select
                                id="assign_washer"
                                value={form.data.assigned_washer_id}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    form.setData((prev) => ({
                                        ...prev,
                                        assigned_washer_id: val,
                                        assigned_machine_id:
                                            val || prev.assigned_dryer_id || '',
                                    }));
                                }}
                                className="mt-1 block h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium focus:border-[#01B5E5] focus:outline-none sm:h-10 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                                <option value="">
                                    Automatic washer assignment / queue
                                </option>
                                {washers.map((m) => (
                                    <option
                                        key={m.id}
                                        value={m.id}
                                        disabled={
                                            m.status !== 'available' &&
                                            String(m.id) !==
                                                String(
                                                    form.data
                                                        .assigned_washer_id,
                                                )
                                        }
                                    >
                                        {m.stack_bay
                                            ? `[Bay ${m.stack_bay}] `
                                            : ''}
                                        {m.code} —{' '}
                                        {m.status === 'available'
                                            ? 'Available'
                                            : `In Use (${m.status})`}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Dryer Slot Selector (if service requires dry) */}
                    {needsDryer && (
                        <div>
                            <Label
                                htmlFor="assign_dryer"
                                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                            >
                                <Wind className="size-3.5 text-amber-500" />
                                <span>Allocate Commercial Dryer</span>
                            </Label>
                            <select
                                id="assign_dryer"
                                value={form.data.assigned_dryer_id}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    form.setData((prev) => ({
                                        ...prev,
                                        assigned_dryer_id: val,
                                        assigned_machine_id:
                                            prev.assigned_washer_id ||
                                            val ||
                                            '',
                                    }));
                                }}
                                className="mt-1 block h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium focus:border-[#01B5E5] focus:outline-none sm:h-10 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                                <option value="">
                                    Automatic dryer assignment / queue
                                </option>
                                {dryers.map((m) => (
                                    <option
                                        key={m.id}
                                        value={m.id}
                                        disabled={
                                            m.status !== 'available' &&
                                            String(m.id) !==
                                                String(
                                                    form.data.assigned_dryer_id,
                                                )
                                        }
                                    >
                                        {m.stack_bay
                                            ? `[Bay ${m.stack_bay}] `
                                            : ''}
                                        {m.code} —{' '}
                                        {m.status === 'available'
                                            ? 'Available'
                                            : `In Use (${m.status})`}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-3">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            className="h-9 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 sm:h-10 sm:rounded-2xl dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="flex h-9 items-center gap-2 rounded-xl bg-[#01B5E5] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#0196be] disabled:opacity-50 sm:h-10 sm:rounded-2xl sm:px-5"
                        >
                            {form.processing && (
                                <Spinner className="size-3.5 text-white" />
                            )}
                            <span>Save Assignment</span>
                        </Button>
                    </div>
                </fieldset>
            </form>
        </BaseModal>
    );
}
