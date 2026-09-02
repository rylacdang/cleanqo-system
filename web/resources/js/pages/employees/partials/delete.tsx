import { router } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { destroy } from '@/routes/employees';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { EmployeeItem } from './edit';

interface DeleteEmployeeProps {
    employee: EmployeeItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function Delete({
    employee,
    open,
    onOpenChange,
}: DeleteEmployeeProps) {
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = () => {
        if (!employee) return;

        setIsDeleting(true);
        router.visit(destroy.delete(employee.id), {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
            },
            onSuccess: () => {
                onOpenChange(false);
            },
        });
    };

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            icon={AlertTriangle}
            iconClassName="bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
            title="Delete Employee Account"
            description={
                <>
                    Are you sure you want to delete the account for{' '}
                    <strong className="text-slate-900 dark:text-white">
                        {employee?.name}
                    </strong>{' '}
                    ({employee?.email})? This action cannot be undone.
                </>
            }
            maxWidth="md"
        >
            <div className="mt-6 flex flex-row items-center justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    className="h-10 rounded-2xl border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                >
                    Cancel
                </Button>
                <Button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDelete}
                    className="inline-flex h-10 items-center gap-2 rounded-2xl bg-rose-600 px-5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
                >
                    {isDeleting && <Spinner className="size-3.5 text-white" />}
                    <span>Delete Account</span>
                </Button>
            </div>
        </BaseModal>
    );
}
export { Delete };
