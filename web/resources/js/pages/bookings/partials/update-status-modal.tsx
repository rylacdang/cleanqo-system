import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import { updateStatus } from '@/routes/bookings';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { BookingItem } from './assign-modal';

export interface StatusOption {
    value: string;
    label: string;
    badge: string;
}

interface UpdateStatusModalProps {
    booking: BookingItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    statuses: StatusOption[];
}

export default function UpdateStatusModal({
    booking,
    open,
    onOpenChange,
    statuses,
}: UpdateStatusModalProps) {
    const form = useForm({
        status: '',
        notes: '',
    });

    useEffect(() => {
        if (booking) {
            form.setData({
                status: booking.status,
                notes: '',
            });
        }
    }, [booking]);

    if (!booking) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(updateStatus.put(booking.id).url, {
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
            title={`Update Status — ${booking.booking_code}`}
            description={`Transition the operational status of ${booking.customer_name}'s booking.`}
            maxWidth="md"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Operational Status *
                    </Label>
                    <div className="mt-2 space-y-2">
                        {statuses.map((s) => (
                            <label
                                key={s.value}
                                className={`flex cursor-pointer items-center justify-between rounded-2xl border p-3 text-xs transition-all ${
                                    form.data.status === s.value
                                        ? 'border-[#01B5E5] bg-sky-500/5 font-bold ring-2 ring-[#01B5E5]/20'
                                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
                                }`}
                            >
                                <div className="flex items-start gap-2.5">
                                    <input
                                        type="radio"
                                        name="status_radio"
                                        value={s.value}
                                        checked={form.data.status === s.value}
                                        onChange={(e) =>
                                            form.setData(
                                                'status',
                                                e.target.value,
                                            )
                                        }
                                        className="mt-0.5 size-3.5 text-[#01B5E5] focus:ring-[#01B5E5]"
                                    />
                                    <div>
                                        <div className="font-bold text-slate-900 dark:text-white">
                                            {s.label}
                                        </div>
                                        <div className="text-[10px] text-slate-400">
                                            {s.value === 'pending' &&
                                                'Waiting in intake queue'}
                                            {s.value === 'assigned' &&
                                                'Machine bay reserved, timer idle'}
                                            {s.value === 'in_progress' &&
                                                'Clothes loaded, machine countdown timer active'}
                                            {s.value === 'ready_for_pickup' &&
                                                'Folded & bagged, machine freed back to available'}
                                            {s.value === 'completed' &&
                                                'Claimed by customer & marked paid'}
                                            {s.value === 'cancelled' &&
                                                'Booking cancelled & machine released'}
                                        </div>
                                    </div>
                                </div>
                                <span
                                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${s.badge}`}
                                >
                                    {s.value}
                                </span>
                            </label>
                        ))}
                    </div>
                </div>

                <div>
                    <Label
                        htmlFor="status_notes"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Transition Notes (Optional)
                    </Label>
                    <textarea
                        id="status_notes"
                        rows={2}
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        placeholder="e.g. Clothes folded in Bag #12, ready for customer pickup..."
                        className="mt-1 block w-full rounded-2xl border border-slate-200 bg-white p-3 text-xs focus:border-[#01B5E5] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                </div>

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
                        <span>Update Status</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}
