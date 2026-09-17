import { Head, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { index } from '@/routes/staff';
import {
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableEmpty,
    DataTableHead,
    DataTableHeader,
    DataTableRow,
} from '@/components/data-table';
import Filterable from '@/components/filterable';
import Pagination, { type PaginationLink } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import type { StaffItem } from '@/types/staff';
import Create from './partials/create';
import Delete from './partials/delete';
import Edit from './partials/edit';

export type { StaffItem };

interface Props {
    staff: {
        data: StaffItem[];
        links?: PaginationLink[] | Record<string, string | null>;
        meta?: {
            current_page: number;
            from: number | null;
            last_page: number;
            links: PaginationLink[];
            path: string;
            per_page: number;
            to: number | null;
            total: number;
        };
        current_page?: number;
        last_page?: number;
        total?: number;
        from?: number | null;
        to?: number | null;
    };
    filters?: {
        search?: string | null;
    };
}

export default function StaffIndex({ staff, filters }: Props) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingStaff, setEditingStaff] = useState<StaffItem | null>(null);
    const [deletingStaff, setDeletingStaff] = useState<StaffItem | null>(null);

    useEffect(() => {
        setSearchTerm(filters?.search || '');
    }, [filters?.search]);

    const paginationLinks =
        staff.meta?.links || (Array.isArray(staff.links) ? staff.links : []);
    const totalCount = staff.meta?.total ?? staff.total;
    const fromCount = staff.meta?.from ?? staff.from ?? 0;
    const toCount = staff.meta?.to ?? staff.to ?? 0;

    const handleSearchChange = (newVal: string) => {
        setSearchTerm(newVal);
        // Automatically reset and filter immediately when search is cleared
        if (newVal.trim() === '' && filters?.search) {
            router.visit(index.get(), {
                preserveState: true,
                replace: true,
            });
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.visit(
            index.get({ query: { search: searchTerm.trim() || undefined } }),
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    const handleClearSearch = () => {
        setSearchTerm('');
        if (filters?.search) {
            router.visit(index.get(), { preserveState: true, replace: true });
        }
    };

    return (
        <>
            <Head title="Staff Management" />

            <div className="space-y-4 p-3 sm:space-y-6 sm:p-6 lg:p-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                <Users className="size-4" />
                            </span>
                            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Staff Management
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Create and manage staff user accounts for Holy
                            Spirit branch operations.
                        </p>
                    </div>

                    <div className="flex w-full items-center gap-3 sm:w-auto">
                        <Button
                            onClick={() => setIsCreateOpen(true)}
                            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-[#01B5E5] px-3.5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md sm:h-10 sm:w-auto sm:rounded-2xl sm:px-4"
                        >
                            <Plus className="size-4" />
                            <span>New Staff</span>
                        </Button>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white shadow-xs sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900">
                    <Filterable
                        title="All Staff"
                        total={totalCount}
                        search={{
                            value: searchTerm,
                            onChange: handleSearchChange,
                            onSubmit: handleSearchSubmit,
                            onClear: handleClearSearch,
                            placeholder: 'Search by name or email...',
                            className: 'w-full sm:w-72',
                        }}
                    />

                    <DataTable className="min-w-[700px]">
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-4 whitespace-nowrap sm:pl-6">
                                    Staff
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Role
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Branch
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Date Created
                                </DataTableHead>
                                <DataTableHead className="pr-4 text-right whitespace-nowrap sm:pr-6">
                                    Actions
                                </DataTableHead>
                            </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                            {staff.data.length === 0 ? (
                                <DataTableEmpty
                                    colSpan={5}
                                    icon={Users}
                                    message="No staff accounts found."
                                />
                            ) : (
                                staff.data.map((staff) => (
                                    <DataTableRow key={staff.id}>
                                        <DataTableCell className="py-2.5 pl-4 whitespace-nowrap sm:py-3 sm:pl-6">
                                            <div className="flex items-center gap-2 sm:gap-2.5">
                                                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-[#01B5E5] text-[10px] font-black text-white shadow-xs sm:size-8 sm:rounded-xl sm:text-[11px]">
                                                    {staff.initials}
                                                </div>
                                                <div>
                                                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                                                        {staff.name}
                                                    </div>
                                                    <div className="text-[10.5px] text-slate-400">
                                                        {staff.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </DataTableCell>

                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-[#01B5E5] dark:bg-sky-950/60 dark:text-sky-300">
                                                <UserCheck className="size-3" />
                                                <span>{staff.role_label}</span>
                                            </span>
                                        </DataTableCell>

                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                                Holy Spirit Branch
                                            </span>
                                        </DataTableCell>

                                        <DataTableCell className="py-2.5 text-xs whitespace-nowrap text-slate-500 sm:py-3 dark:text-slate-400">
                                            {staff.created_at_formatted ||
                                                'Recently'}
                                        </DataTableCell>

                                        <DataTableCell className="py-2.5 pr-4 text-right whitespace-nowrap sm:py-3 sm:pr-6">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setEditingStaff(staff)
                                                    }
                                                    className="flex size-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] sm:size-8 sm:rounded-xl dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                                                    title="Edit staff"
                                                >
                                                    <Pencil className="size-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingStaff(staff)
                                                    }
                                                    className="flex size-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 sm:size-8 sm:rounded-xl dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                                                    title="Delete staff"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        </DataTableCell>
                                    </DataTableRow>
                                ))
                            )}
                        </DataTableBody>
                    </DataTable>

                    <Pagination
                        links={paginationLinks}
                        from={fromCount}
                        to={toCount}
                        total={totalCount}
                        itemLabel="staff"
                    />
                </div>
            </div>

            <Create open={isCreateOpen} onOpenChange={setIsCreateOpen} />

            <Edit
                staff={editingStaff}
                open={!!editingStaff}
                onOpenChange={(open) => !open && setEditingStaff(null)}
            />

            <Delete
                staff={deletingStaff}
                open={!!deletingStaff}
                onOpenChange={(open) => !open && setDeletingStaff(null)}
            />
        </>
    );
}
