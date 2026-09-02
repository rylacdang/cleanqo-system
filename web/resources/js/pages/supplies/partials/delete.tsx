import { useForm } from '@inertiajs/react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { destroy } from '@/routes/supplies';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { SupplyItem } from './edit';

interface DeleteSupplyProps {
    supply: SupplyItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function Delete({
    supply,
    open,
    onOpenChange,
}: DeleteSupplyProps) {
    const form = useForm({});

    const handleClose = () => {
        onOpenChange(false);
    };

    const handleDelete = (e: React.FormEvent) => {
        e.preventDefault();
        if (!supply) return;

        form.submit(destroy.delete(supply.id), {
            preserveScroll: true,
            onSuccess: () => {
                handleClose();
            },
        });
    };

    if (!supply) return null;

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            icon={AlertTriangle}
            title="Delete Inventory Item"
            description="Are you sure you want to remove this supply item from inventory?"
            maxWidth="sm"
        >
            <form onSubmit={handleDelete} className="space-y-4 pt-2">
                <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4 text-xs dark:border-rose-900/50 dark:bg-rose-950/30">
                    <p className="font-semibold text-rose-950 dark:text-rose-200">
                        You are about to delete{' '}
                        <span className="font-bold underline">
                            {supply.name}
                        </span>
                        .
                    </p>
                    <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                        Current recorded stock ({supply.stock} {supply.unit})
                        will be permanently deleted.
                    </p>
                </div>

                <div className="mt-6 flex flex-row items-center justify-end gap-2 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleClose}
                        className="h-10 rounded-2xl border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="inline-flex h-10 items-center gap-2 rounded-2xl bg-rose-600 px-5 text-xs font-bold text-white shadow-sm shadow-rose-500/20 hover:bg-rose-700"
                    >
                        {form.processing ? (
                            <Spinner className="size-3.5 text-white" />
                        ) : (
                            <Trash2 className="size-3.5" />
                        )}
                        <span>Delete Item</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}

export { Delete };
