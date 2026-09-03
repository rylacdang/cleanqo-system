import { useForm } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Clock, Wrench } from 'lucide-react';
import { useEffect } from 'react';
import { updateStatus } from '@/routes/machines';
import BaseModal from '@/components/base-modal';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { MachineItem, StatusOption } from '../index';

interface UpdateStatusProps {
    machine: MachineItem | null;
    statuses: StatusOption[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function UpdateStatusModal({
    machine,
    statuses,
    open,
    onOpenChange,
}: UpdateStatusProps) {
    const form = useForm({
        status: 'available',
        notes: '',
    });

    useEffect(() => {
        if (machine) {
            form.setData({
                status: machine.status,
                notes: machine.notes || '',
            });
            form.clearErrors();
        }
    }, [machine]);

    const handleClose = () => {
        form.reset();
        form.clearErrors();
        onOpenChange(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!machine) return;

        form.submit(updateStatus.put(machine.id), {
            preserveScroll: true,
            onSuccess: () => {
                handleClose();
            },
        });
    };

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            icon={Wrench}
            title={`Update Status - ${machine?.code || ''}`}
            description={`Change the operational status for ${machine?.name || 'this unit'}.`}
            maxWidth="md"
        >
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                <div className="space-y-2">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Operational Status{' '}
                        <span className="text-rose-500">*</span>
                    </Label>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {statuses
                            .filter(
                                (st) =>
                                    st.value !== 'running' &&
                                    st.value !== 'completed',
                            )
                            .map((st) => {
                                const isSelected =
                                    form.data.status === st.value;
                                return (
                                    <button
                                        key={st.value}
                                        type="button"
                                        onClick={() =>
                                            form.setData('status', st.value)
                                        }
                                        className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                                            isSelected
                                                ? 'border-[#01B5E5] bg-[#01B5E5]/10 font-bold text-[#01B5E5] shadow-xs'
                                                : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        {st.value === 'available' && (
                                            <CheckCircle2 className="mb-1 size-4 text-emerald-500" />
                                        )}
                                        {st.value === 'reserved' && (
                                            <Clock className="mb-1 size-4 text-blue-500" />
                                        )}
                                        {st.value === 'maintenance' && (
                                            <Wrench className="mb-1 size-4 text-purple-500" />
                                        )}
                                        {st.value === 'out_of_order' && (
                                            <AlertCircle className="mb-1 size-4 text-rose-500" />
                                        )}
                                        <span className="text-xs">
                                            {st.label}
                                        </span>
                                    </button>
                                );
                            })}
                    </div>
                    <InputError message={form.errors.status} />
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="status_notes"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Maintenance / Log Notes
                    </Label>
                    <Input
                        id="status_notes"
                        type="text"
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        placeholder="e.g. Descaling completed, drum clean"
                        className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 px-3.5 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                    />
                    <InputError message={form.errors.notes} />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={handleClose}
                        className="h-10 rounded-2xl px-4 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md"
                    >
                        {form.processing ? (
                            <Spinner className="size-4" />
                        ) : (
                            <Wrench className="size-4" />
                        )}
                        <span>Update Status</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}
