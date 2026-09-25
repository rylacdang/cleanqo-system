import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    Boxes,
    CheckCircle2,
    Package,
    Pencil,
    Plus,
    Sparkles,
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
import Filterable, {
    FilterableSearch,
    FilterableSelect,
} from '@/components/filterable';
import Pagination, { type PaginationLink } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import type {
    SupplyCategoryOption as CategoryOption,
    SupplyItem,
} from '@/types/supply';
import Create from './partials/create';
import Delete from './partials/delete';
import Edit from './partials/edit';
import ForecastModal from './partials/forecast-modal';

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
    const [isForecastOpen, setIsForecastOpen] = useState(false);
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

            <div className="space-y-4 p-3 sm:space-y-6 sm:p-6 lg:p-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                <Boxes className="size-4" />
                            </span>
                            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Supplies & Detergents Inventory
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Track detergent, softener, bleach, and packaging
                            stock levels for the Holy Spirit branch.
                        </p>
                    </div>

                    <div className="flex w-full items-center gap-2.5 sm:w-auto">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsForecastOpen(true)}
                            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-sky-200/80 bg-sky-50/50 px-3.5 text-xs font-bold text-[#01B5E5] transition-all hover:border-sky-300 hover:bg-sky-100/60 dark:border-sky-900/50 dark:bg-sky-950/20 dark:text-sky-300 dark:hover:bg-sky-950/40 sm:h-10 sm:w-auto sm:rounded-2xl sm:px-4"
                        >
                            <Sparkles className="size-4 text-[#01B5E5]" />
                            <span>AI Forecast</span>
                        </Button>
                        <Button
                            onClick={() => setIsCreateOpen(true)}
                            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-[#01B5E5] px-3.5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md sm:h-10 sm:w-auto sm:rounded-2xl sm:px-4"
                        >
                            <Plus className="size-4" />
                            <span>Add Supply Item</span>
                        </Button>
                    </div>
                </div>

                {/* Metric Summary Stat Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
                    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5] sm:size-11 sm:rounded-2xl">
                            <Package className="size-4 sm:size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase sm:text-[11px]">
                                Total Catalog
                            </span>
                            <div className="text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
                                {totalCount ?? 0}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 sm:size-11 sm:rounded-2xl">
                            <AlertTriangle className="size-4 sm:size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase sm:text-[11px]">
                                Low Stock
                            </span>
                            <div className="text-lg font-extrabold text-amber-600 sm:text-xl dark:text-amber-400">
                                {metrics.low_stock_count}
                            </div>
                        </div>
                    </div>

                    <div className="col-span-2 flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs sm:col-span-1 sm:gap-4 sm:rounded-3xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 sm:size-11 sm:rounded-2xl">
                            <AlertCircle className="size-4 sm:size-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase sm:text-[11px]">
                                Out of Stock
                            </span>
                            <div className="text-lg font-extrabold text-rose-600 sm:text-xl dark:text-rose-400">
                                {metrics.out_of_stock_count}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white shadow-xs sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900">
                    <Filterable title="Inventory Catalog" total={totalCount}>
                        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
                            {/* Search on top on mobile, right on desktop */}
                            <div className="order-1 w-full sm:order-2 sm:w-64">
                                <FilterableSearch
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    onSubmit={handleSearchSubmit}
                                    onClear={handleClearSearch}
                                    placeholder="Search supply item..."
                                    className="w-full sm:w-64"
                                />
                            </div>

                            {/* Filters on bottom on mobile, left on desktop */}
                            <div className="order-2 grid w-full grid-cols-2 gap-2 sm:order-1 sm:flex sm:w-auto sm:items-center sm:gap-2.5">
                                <FilterableSelect
                                    value={selectedCategory}
                                    onValueChange={handleCategoryChange}
                                    placeholder="All Categories"
                                    className="w-full sm:w-40"
                                    options={[
                                        {
                                            label: 'All Categories',
                                            value: 'all',
                                        },
                                        ...categories.map((c) => ({
                                            label: c.label,
                                            value: c.value,
                                        })),
                                    ]}
                                />
                                <FilterableSelect
                                    value={selectedStatus}
                                    onValueChange={handleStatusChange}
                                    placeholder="All Statuses"
                                    className="w-full sm:w-36"
                                    options={[
                                        { label: 'All Statuses', value: 'all' },
                                        {
                                            label: 'In Stock',
                                            value: 'in_stock',
                                        },
                                        {
                                            label: 'Low Stock',
                                            value: 'low_stock',
                                        },
                                        {
                                            label: 'Out of Stock',
                                            value: 'out_of_stock',
                                        },
                                    ]}
                                />
                            </div>
                        </div>
                    </Filterable>

                    <DataTable className="min-w-[760px]">
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-4 whitespace-nowrap sm:pl-6">
                                    Item & Category
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Current Stock
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Min Alert
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Unit Price
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Status
                                </DataTableHead>
                                <DataTableHead className="pr-4 text-right whitespace-nowrap sm:pr-6">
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
                                        <DataTableCell className="py-2.5 pl-4 whitespace-nowrap sm:py-3 sm:pl-6">
                                            <div className="max-w-[200px] sm:max-w-[260px] lg:max-w-[320px]">
                                                <div
                                                    className="truncate text-xs font-bold text-slate-900 dark:text-white"
                                                    title={item.name}
                                                >
                                                    {item.name}
                                                </div>
                                                <div className="mt-0.5 inline-flex items-center text-[10px] font-bold text-slate-400">
                                                    {item.category_label}
                                                </div>
                                            </div>
                                        </DataTableCell>

                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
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

                                        <DataTableCell className="py-2.5 text-xs whitespace-nowrap text-slate-500 sm:py-3 dark:text-slate-400">
                                            {item.min_stock_alert} {item.unit}
                                        </DataTableCell>

                                        <DataTableCell className="py-2.5 text-xs font-bold whitespace-nowrap text-slate-800 sm:py-3 dark:text-slate-200">
                                            {item.unit_price_formatted}
                                        </DataTableCell>

                                        <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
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

                                        <DataTableCell className="py-2.5 pr-4 text-right whitespace-nowrap sm:py-3 sm:pr-6">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setEditingSupply(item)
                                                    }
                                                    className="flex size-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] sm:size-8 sm:rounded-xl dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                                                    title="Edit supply item"
                                                >
                                                    <Pencil className="size-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingSupply(item)
                                                    }
                                                    className="flex size-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 sm:size-8 sm:rounded-xl dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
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

            <ForecastModal
                open={isForecastOpen}
                onOpenChange={setIsForecastOpen}
            />
        </>
    );
}
