import { useForm } from '@inertiajs/react';
import { Clock, Play, User, Waves, Wind, Zap } from 'lucide-react';
import { useEffect } from 'react';
import { start } from '@/routes/machines';
import BaseModal from '@/components/base-modal';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { MachineItem } from '../index';

interface CycleModeOption {
    value: string;
    label: string;
    default_minutes: number;
}

interface StartCycleProps {
    machine: MachineItem | null;
    cycleModes: CycleModeOption[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function StartCycleModal({
    machine,
    cycleModes,
    open,
    onOpenChange,
}: StartCycleProps) {
    const form = useForm({
        cycle_mode: 'wash',
        duration_minutes: 37,
        customer_name: '',
        order_reference: '',
        notes: '',
    });

    useEffect(() => {
        if (machine) {
            form.setData({
                cycle_mode: 'wash',
                duration_minutes: machine.wash_duration_minutes || 37,
                customer_name: '',
                order_reference: '',
                notes: '',
            });
            form.clearErrors();
        }
    }, [machine]);

    const handleClose = () => {
        form.reset();
        form.clearErrors();
        onOpenChange(false);
    };

    const handleModeSelect = (mode: string) => {
        let duration = 37;
        if (mode === 'wash') {
            duration = machine?.wash_duration_minutes || 37;
        } else if (mode === 'dry') {
            duration = machine?.dry_duration_minutes || 40;
        } else if (mode === 'wash_and_dry') {
            duration =
                (machine?.wash_duration_minutes || 37) +
                (machine?.dry_duration_minutes || 40);
        }

        form.setData((prev) => ({
            ...prev,
            cycle_mode: mode,
            duration_minutes: duration,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!machine) return;

        form.submit(start.post(machine.id), {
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
            icon={Play}
            title={`Start Cycle - ${machine?.code || ''}`}
            description={`Configure cycle parameters and start timer for ${machine?.name || 'unit'}.`}
            maxWidth="md"
        >
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                <div className="space-y-2">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Cycle Mode <span className="text-rose-500">*</span>
                    </Label>
                    <div className="grid grid-cols-3 gap-2">
                        {cycleModes.map((mode) => {
                            const isSelected =
                                form.data.cycle_mode === mode.value;
                            return (
                                <button
                                    key={mode.value}
                                    type="button"
                                    onClick={() => handleModeSelect(mode.value)}
                                    className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                                        isSelected
                                            ? 'border-[#01B5E5] bg-[#01B5E5]/10 font-bold text-[#01B5E5] shadow-xs'
                                            : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    {mode.value === 'wash' && (
                                        <Waves className="mb-1 size-4" />
                                    )}
                                    {mode.value === 'dry' && (
                                        <Wind className="mb-1 size-4" />
                                    )}
                                    {mode.value === 'wash_and_dry' && (
                                        <Zap className="mb-1 size-4" />
                                    )}
                                    <span className="text-xs">
                                        {mode.label}
                                    </span>
                                    <span className="mt-0.5 text-[10px] text-slate-400">
                                        {mode.value === 'wash'
                                            ? `${machine?.wash_duration_minutes || 37} mins`
                                            : mode.value === 'dry'
                                              ? `${machine?.dry_duration_minutes || 40} mins`
                                              : `${(machine?.wash_duration_minutes || 37) + (machine?.dry_duration_minutes || 40)} mins`}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    <InputError message={form.errors.cycle_mode} />
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="duration_minutes"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Duration (Minutes){' '}
                        <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                        <Clock className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            id="duration_minutes"
                            type="number"
                            min={1}
                            max={240}
                            value={form.data.duration_minutes}
                            onChange={(e) =>
                                form.setData(
                                    'duration_minutes',
                                    parseInt(e.target.value) || 1,
                                )
                            }
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            required
                        />
                    </div>
                    <InputError message={form.errors.duration_minutes} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="customer_name"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Customer Name (Optional)
                        </Label>
                        <div className="relative">
                            <User className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                id="customer_name"
                                type="text"
                                value={form.data.customer_name}
                                onChange={(e) =>
                                    form.setData(
                                        'customer_name',
                                        e.target.value,
                                    )
                                }
                                placeholder="e.g. Juan Dela Cruz"
                                className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            />
                        </div>
                        <InputError message={form.errors.customer_name} />
                    </div>

                    <div className="space-y-1.5">
                        <Label
                            htmlFor="order_reference"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Order Reference (Optional)
                        </Label>
                        <Input
                            id="order_reference"
                            type="text"
                            value={form.data.order_reference}
                            onChange={(e) =>
                                form.setData('order_reference', e.target.value)
                            }
                            placeholder="e.g. ORD-2026-085"
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 px-3.5 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                        />
                        <InputError message={form.errors.order_reference} />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="start_notes"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Notes (Optional)
                    </Label>
                    <Input
                        id="start_notes"
                        type="text"
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        placeholder="e.g. Extra spin cycle requested"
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
                            <Play className="size-4 fill-current" />
                        )}
                        <span>Start Active Timer</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}
