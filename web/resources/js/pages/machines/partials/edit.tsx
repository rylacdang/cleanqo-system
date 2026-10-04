import { useOperation } from '@/hooks/use-operation';
import { useForm } from '@inertiajs/react';
import { Cpu, Hash, Pencil } from 'lucide-react';
import { useEffect } from 'react';
import { update } from '@/routes/machines';
import BaseModal from '@/components/base-modal';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { MachineItem } from '../index';

interface EditMachineProps {
    machine: MachineItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function EditMachineModal({
    machine,
    open,
    onOpenChange,
}: EditMachineProps) {
    const operation = useOperation();
    const form = useForm({
        name: '',
        model_number: '',
        serial_number: '',
        duration_minutes: 37,
        wash_duration_minutes: 37,
        dry_duration_minutes: 40,
        notes: '',
    });

    useEffect(() => {
        if (machine) {
            const defaultDur =
                machine.duration_minutes ||
                (machine.type === 'dryer'
                    ? machine.dry_duration_minutes || 40
                    : machine.wash_duration_minutes || 37);

            form.setData({
                name: machine.name,
                model_number: machine.model_number || '',
                serial_number: machine.serial_number || '',
                duration_minutes: defaultDur,
                wash_duration_minutes:
                    machine.type === 'washer'
                        ? defaultDur
                        : machine.wash_duration_minutes || 37,
                dry_duration_minutes:
                    machine.type === 'dryer'
                        ? defaultDur
                        : machine.dry_duration_minutes || 40,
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

        form.submit(update.put(machine.id), {
            preserveScroll: true,
            onSuccess: () => {
                handleClose();
            },
        });
    };

    const isDryer = machine?.type === 'dryer';

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            icon={Pencil}
            title={`Edit Specifications — ${machine?.code || ''}`}
            description={`Update machine metadata, model info, and default cycle presets.`}
            maxWidth="lg"
        >
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                {/* Hardware Specification Info */}
                {machine && (
                    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:rounded-2xl dark:border-slate-800 dark:bg-slate-800/40">
                        <div className="flex items-center gap-2">
                            <span
                                className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-black uppercase ${
                                    isDryer
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                        : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                                }`}
                            >
                                {isDryer ? 'Dryer' : 'Washer'}
                            </span>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                Bay {machine.stack_bay ?? '—'}
                            </span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">
                            {machine.capacity_formatted} Capacity
                        </span>
                    </div>
                )}

                <div className="space-y-1.5">
                    <Label
                        htmlFor="machine_name"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Machine Name <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                        <Cpu className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            id="machine_name"
                            type="text"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="e.g. Machine 01"
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            required
                        />
                    </div>
                    <InputError message={form.errors.name} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="model_number"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Model Number
                        </Label>
                        <Input
                            id="model_number"
                            type="text"
                            value={form.data.model_number}
                            onChange={(e) =>
                                form.setData('model_number', e.target.value)
                            }
                            placeholder={
                                isDryer
                                    ? 'e.g. CleanQo Commercial Dryer 10.5KG'
                                    : 'e.g. CleanQo Commercial Washer 10.5KG'
                            }
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 px-3.5 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                        />
                        <InputError message={form.errors.model_number} />
                    </div>

                    <div className="space-y-1.5">
                        <Label
                            htmlFor="serial_number"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Serial Number
                        </Label>
                        <div className="relative">
                            <Hash className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                id="serial_number"
                                type="text"
                                value={form.data.serial_number}
                                onChange={(e) =>
                                    form.setData(
                                        'serial_number',
                                        e.target.value,
                                    )
                                }
                                placeholder="e.g. SN-88401"
                                className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            />
                        </div>
                        <InputError message={form.errors.serial_number} />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="duration_minutes"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        {isDryer
                            ? 'Default Dry Duration (Mins)'
                            : 'Default Wash Duration (Mins)'}{' '}
                        <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                        id="duration_minutes"
                        type="number"
                        min={1}
                        max={240}
                        value={form.data.duration_minutes}
                        onChange={(e) => {
                            const val = parseInt(e.target.value) || 1;
                            form.setData((prev) => ({
                                ...prev,
                                duration_minutes: val,
                                wash_duration_minutes:
                                    machine?.type === 'washer'
                                        ? val
                                        : prev.wash_duration_minutes,
                                dry_duration_minutes:
                                    machine?.type === 'dryer'
                                        ? val
                                        : prev.dry_duration_minutes,
                            }));
                        }}
                        className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 px-3.5 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                        required
                    />
                    <InputError
                        message={
                            form.errors.duration_minutes ||
                            (isDryer
                                ? form.errors.dry_duration_minutes
                                : form.errors.wash_duration_minutes)
                        }
                    />
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="notes"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Notes
                    </Label>
                    <Input
                        id="notes"
                        type="text"
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        placeholder="e.g. Front row bay unit"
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
                        disabled={!operation?.is_open || form.processing}
                        className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md"
                    >
                        {form.processing ? (
                            <Spinner className="size-4" />
                        ) : (
                            <Pencil className="size-4" />
                        )}
                        <span>Save Changes</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}
