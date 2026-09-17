import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    Boxes,
    CheckCircle2,
    Package,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { index } from '@/routes/supplies';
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
import type {
    SupplyCategoryOption as CategoryOption,
    SupplyItem,
} from '@/types/supply';
import Create from './partials/create';
import Delete from './partials/delete';
import Edit from './partials/edit';

export type { CategoryOption, SupplyItem };

interface Props {
    supplies: {
        data: SupplyItem[];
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
    categories: CategoryOption[];
    metrics: {
        low_stock_count: number;
        out_of_stock_count: number;
    };
    filters?: {
        search?: string | null;
        category?: string | null;
        status?: string | null;
    };
}

export default function SuppliesIndex({
    supplies,
    categories,
    metrics,
    filters,
}: Props) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [selectedCategory, setSelectedCategory] = useState(
        filters?.category || 'all',
    );
    const [selectedStatus, setSelectedStatus] = useState(
        filters?.status || 'all',
    );
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingSupply, setEditingSupply] = useState<SupplyItem | null>(null);
    const [deletingSupply, setDeletingSupply] = useState<SupplyItem | null>(
        null,
    );

    useEffect(() => {
        setSearchTerm(filters?.search || '');
        setSelectedCategory(filters?.category || 'all');
        setSelectedStatus(filters?.status || 'all');
    }, [filters?.search, filters?.category, filters?.status]);

    const paginationLinks =
        supplies.meta?.links ||
        (Array.isArray(supplies.links) ? supplies.links : []);
    const totalCount = supplies.meta?.total ?? supplies.total;
    const fromCount = supplies.meta?.from ?? supplies.from ?? 0;
    const toCount = supplies.meta?.to ?? supplies.to ?? 0;

    const applyFilters = (search: string, category: string, status: string) => {
        router.visit(
            index.get({
                query: {
                    search: search.trim() || undefined,
                    category: category !== 'all' ? category : undefined,
                    status: status !== 'all' ? status : undefined,
                },
            }),
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    const handleSearchChange = (newVal: string) => {
        setSearchTerm(newVal);
        if (newVal.trim() === '' && filters?.search) {
            applyFilters('', selectedCategory, selectedStatus);
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters(searchTerm, selectedCategory, selectedStatus);
    };

    const handleClearSearch = () => {
        setSearchTerm('');
        if (filters?.search) {
            applyFilters('', selectedCategory, selectedStatus);
        }
    };

    const handleCategoryChange = (val: string) => {
        setSelectedCategory(val);
        applyFilters(searchTerm, val, selectedStatus);
    };

    const handleStatusChange = (val: string) => {
        setSelectedStatus(val);
        applyFilters(searchTerm, selectedCategory, val);
    };

    return (
        <>
            <Head title="Supplies & Inventory" />

            <div className="space-y-6 p-4 sm:p-6 lg:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                <Boxes className="size-4" />
                            </span>
                            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Supplies & Detergents Inventory
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Track detergent, softener, bleach, and packaging
                            stock levels for the Holy Spirit branch.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            onClick={() => setIsCreateOpen(true)}
                            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-4 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md"
                        >
                            <Plus className="size-4" />
                            <span>Add Supply Item</span>
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-[#01B5E5]">
                            <Package className="size-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold text-slate-400 uppercase">
                                Total Catalog Items
                            </span>
                            <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                                {totalCount ?? 0}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
                            <AlertTriangle className="size-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold text-slate-400 uppercase">
                                Low Stock Items
                            </span>
                            <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
                                {metrics.low_stock_count}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500">
                            <AlertCircle className="size-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold text-slate-400 uppercase">
                                Out of Stock
                            </span>
                            <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400">
                                {metrics.out_of_stock_count}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-3xl border border-slate-100 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <Filterable
                        title="Inventory Catalog"
                        total={totalCount}
                        search={{
                            value: searchTerm,
                            onChange: handleSearchChange,
                            onSubmit: handleSearchSubmit,
                            onClear: handleClearSearch,
                            placeholder: 'Search supply item...',
                        }}
                        selects={[
                            {
                                value: selectedCategory,
                                onValueChange: handleCategoryChange,
                                placeholder: 'All Categories',
                                options: [
                                    { label: 'All Categories', value: 'all' },
                                    ...categories.map((c) => ({
                                        label: c.label,
                                        value: c.value,
                                    })),
                                ],
                            },
                            {
                                value: selectedStatus,
                                onValueChange: handleStatusChange,
                                placeholder: 'All Statuses',
                                options: [
                                    { label: 'All Statuses', value: 'all' },
                                    { label: 'In Stock', value: 'in_stock' },
                                    { label: 'Low Stock', value: 'low_stock' },
                                    {
                                        label: 'Out of Stock',
                                        value: 'out_of_stock',
                                    },
                                ],
                            },
                        ]}
                    />

                    <DataTable>
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-6">
                                    Item & Category
                                </DataTableHead>
                                <DataTableHead>Current Stock</DataTableHead>
                                <DataTableHead>Min Alert</DataTableHead>
                                <DataTableHead>Unit Price</DataTableHead>
                                <DataTableHead>Status</DataTableHead>
                                <DataTableHead className="pr-6 text-right">
                                    Actions
                                </DataTableHead>
                            </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                            {supplies.data.length === 0 ? (
                                <DataTableEmpty
                                    colSpan={6}
                                    icon={Boxes}
                                    message="No inventory supplies found."
                                />
                            ) : (
                                supplies.data.map((item) => (
                                    <DataTableRow key={item.id}>
                                        <DataTableCell className="pl-6">
                                            <div>
                                                <div className="font-bold text-slate-900 dark:text-white">
                                                    {item.name}
                                                </div>
                                                <div className="mt-0.5 inline-flex items-center text-[10px] font-bold text-slate-400">
                                                    {item.category_label}
                                                </div>
                                            </div>
                                        </DataTableCell>

                                        <DataTableCell>
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`size-2 shrink-0 rounded-full ${
                                                        item.is_out_of_stock
                                                            ? 'bg-rose-500'
                                                            : item.is_low_stock
                                                              ? 'bg-amber-500'
                                                              : 'bg-emerald-500'
                                                    }`}
                                                />
                                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                    {item.stock}{' '}
                                                    <span className="text-[11px] font-medium text-slate-400">
                                                        {item.unit}
                                                    </span>
                                                </span>
                                            </div>
                                        </DataTableCell>

                                        <DataTableCell className="text-xs text-slate-500 dark:text-slate-400">
                                            {item.min_stock_alert} {item.unit}
                                        </DataTableCell>

                                        <DataTableCell className="font-bold text-slate-800 dark:text-slate-200">
                                            {item.unit_price_formatted}
                                        </DataTableCell>

                                        <DataTableCell>
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                                    item.is_out_of_stock
                                                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                                        : item.is_low_stock
                                                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                                                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                }`}
                                            >
                                                {item.is_out_of_stock ? (
                                                    <AlertCircle className="size-3 text-rose-500" />
                                                ) : item.is_low_stock ? (
                                                    <AlertTriangle className="size-3 text-amber-500" />
                                                ) : (
                                                    <CheckCircle2 className="size-3 text-emerald-500" />
                                                )}
                                                <span>{item.status_label}</span>
                                            </span>
                                        </DataTableCell>

                                        <DataTableCell className="pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setEditingSupply(item)
                                                    }
                                                    className="flex size-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                                                    title="Edit supply item"
                                                >
                                                    <Pencil className="size-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingSupply(item)
                                                    }
                                                    className="flex size-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                                                    title="Delete supply item"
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
                        itemLabel="supplies"
                    />
                </div>
            </div>

            <Create
                categories={categories}
                open={isCreateOpen}
                onOpenChange={setIsCreateOpen}
            />

            <Edit
                supply={editingSupply}
                categories={categories}
                open={!!editingSupply}
                onOpenChange={(open) => !open && setEditingSupply(null)}
            />

            <Delete
                supply={deletingSupply}
                open={!!deletingSupply}
                onOpenChange={(open) => !open && setDeletingSupply(null)}
            />
        </>
    );
}
