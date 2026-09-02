import { Head, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { index } from '@/routes/employees';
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
import Create from './partials/create';
import Delete from './partials/delete';
import Edit, { type EmployeeItem } from './partials/edit';

interface Props {
    employees: {
        data: EmployeeItem[];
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

export default function EmployeesIndex({ employees, filters }: Props) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<EmployeeItem | null>(
        null,
    );
    const [deletingEmployee, setDeletingEmployee] =
        useState<EmployeeItem | null>(null);

    useEffect(() => {
        setSearchTerm(filters?.search || '');
    }, [filters?.search]);

    const paginationLinks =
        employees.meta?.links ||
        (Array.isArray(employees.links) ? employees.links : []);
    const totalCount = employees.meta?.total ?? employees.total;
    const fromCount = employees.meta?.from ?? employees.from ?? 0;
    const toCount = employees.meta?.to ?? employees.to ?? 0;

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
            <Head title="Staff Management - Cleanqo" />

            <div className="space-y-6 p-4 sm:p-6 lg:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                <Users className="size-4" />
                            </span>
                            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Staff & Employee Management
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Create and manage staff user accounts for Holy
                            Spirit branch operations.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            onClick={() => setIsCreateOpen(true)}
                            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-4 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md"
                        >
                            <Plus className="size-4" />
                            <span>New Employee</span>
                        </Button>
                    </div>
                </div>

                <div className="rounded-3xl border border-slate-100 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <Filterable
                        title="All Employees"
                        total={totalCount}
                        search={{
                            value: searchTerm,
                            onChange: handleSearchChange,
                            onSubmit: handleSearchSubmit,
                            onClear: handleClearSearch,
                            placeholder: 'Search by name or email...',
                        }}
                    />

                    <DataTable>
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-6">
                                    Employee
                                </DataTableHead>
                                <DataTableHead>Role</DataTableHead>
                                <DataTableHead>Branch</DataTableHead>
                                <DataTableHead>Date Created</DataTableHead>
                                <DataTableHead className="pr-6 text-right">
                                    Actions
                                </DataTableHead>
                            </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                            {employees.data.length === 0 ? (
                                <DataTableEmpty
                                    colSpan={5}
                                    icon={Users}
                                    message="No employee accounts found."
                                />
                            ) : (
                                employees.data.map((employee) => (
                                    <DataTableRow key={employee.id}>
                                        <DataTableCell className="pl-6">
                                            <div className="flex items-center gap-3">
                                                <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-[#01B5E5] text-xs font-black text-white shadow-xs">
                                                    {employee.initials}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900 dark:text-white">
                                                        {employee.name}
                                                    </div>
                                                    <div className="text-[11px] text-slate-400">
                                                        {employee.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </DataTableCell>

                                        <DataTableCell>
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-[#01B5E5] dark:bg-sky-950/60 dark:text-sky-300">
                                                <UserCheck className="size-3" />
                                                <span>
                                                    {employee.role_label}
                                                </span>
                                            </span>
                                        </DataTableCell>

                                        <DataTableCell>
                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                                Holy Spirit Branch
                                            </span>
                                        </DataTableCell>

                                        <DataTableCell className="text-slate-500 dark:text-slate-400">
                                            {employee.created_at_formatted ||
                                                'Recently'}
                                        </DataTableCell>

                                        <DataTableCell className="pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setEditingEmployee(
                                                            employee,
                                                        )
                                                    }
                                                    className="flex size-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                                                    title="Edit employee"
                                                >
                                                    <Pencil className="size-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingEmployee(
                                                            employee,
                                                        )
                                                    }
                                                    className="flex size-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                                                    title="Delete employee"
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
                        itemLabel="employees"
                    />
                </div>
            </div>

            <Create open={isCreateOpen} onOpenChange={setIsCreateOpen} />

            <Edit
                employee={editingEmployee}
                open={!!editingEmployee}
                onOpenChange={(open) => !open && setEditingEmployee(null)}
            />

            <Delete
                employee={deletingEmployee}
                open={!!deletingEmployee}
                onOpenChange={(open) => !open && setDeletingEmployee(null)}
            />
        </>
    );
}
