import { useForm } from '@inertiajs/react';
import { KeyRound, Mail, Pencil, User } from 'lucide-react';
import { useEffect } from 'react';
import { update } from '@/routes/employees';
import BaseModal from '@/components/base-modal';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

export interface EmployeeItem {
    id: number;
    name: string;
    email: string;
    role: string;
    role_label: string;
    initials: string;
    created_at: string;
    created_at_formatted: string;
}

interface EditEmployeeProps {
    employee: EmployeeItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function Edit({
    employee,
    open,
    onOpenChange,
}: EditEmployeeProps) {
    const form = useForm({
        name: '',
        email: '',
        password: '',
    });

    useEffect(() => {
        if (employee) {
            form.setData({
                name: employee.name,
                email: employee.email,
                password: '',
            });
            form.clearErrors();
        }
    }, [employee]);

    const handleClose = () => {
        form.reset();
        form.clearErrors();
        onOpenChange(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!employee) return;

        form.submit(update.put(employee.id), {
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
            icon={Pencil}
            title="Edit Employee Account"
            description="Update staff profile details and login access credentials."
            maxWidth="md"
        >
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                    <Label
                        htmlFor="edit_name"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Full Name <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                        <User className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            id="edit_name"
                            type="text"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="e.g. Maria Santos"
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            required
                        />
                    </div>
                    <InputError message={form.errors.name} />
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="edit_email"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Email Address <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                        <Mail className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            id="edit_email"
                            type="email"
                            value={form.data.email}
                            onChange={(e) =>
                                form.setData('email', e.target.value)
                            }
                            placeholder="e.g. maria.santos@cleanqo.ph"
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            required
                        />
                    </div>
                    <InputError message={form.errors.email} />
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                        <Label
                            htmlFor="edit_password"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Password (Optional)
                        </Label>
                        <span className="text-[10px] text-slate-400">
                            Leave empty to keep current
                        </span>
                    </div>
                    <div className="relative">
                        <KeyRound className="absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-slate-400" />
                        <PasswordInput
                            id="edit_password"
                            value={form.data.password}
                            onChange={(e) =>
                                form.setData('password', e.target.value)
                            }
                            placeholder="••••••••"
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                        />
                    </div>
                    <InputError message={form.errors.password} />
                </div>

                <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-3.5 text-xs dark:border-sky-900/50 dark:bg-sky-950/30">
                    <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                            Assigned Branch:
                        </span>
                        <span className="font-bold text-[#01B5E5]">
                            Holy Spirit Branch
                        </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Account Role:</span>
                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                            Staff Employee
                        </span>
                    </div>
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
                        className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 hover:bg-sky-500"
                    >
                        {form.processing && (
                            <Spinner className="size-3.5 text-white" />
                        )}
                        <span>Save Changes</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}
export { Edit };
