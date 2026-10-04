import { Head, router } from '@inertiajs/react';
import { gooeyToast } from 'goey-toast';
import { LoaderCircle, Medal, MessageSquare, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { startConversation } from '@/lib/chat-api';
import { show as showChat } from '@/routes/chat';
import { index } from '@/routes/customers';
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

import type { CustomerItem } from '@/types/customer';

export type { CustomerItem };

interface Props {
    customers: {
        data: CustomerItem[];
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

const LOYALTY_TIERS = [
    {
        label: 'Gold',
        points: 60,
        style: 'text-amber-600 dark:text-amber-300',
    },
    {
        label: 'Silver',
        points: 30,
        style: 'text-slate-500 dark:text-slate-300',
    },
    {
        label: 'Bronze',
        points: 10,
        style: 'text-orange-700 dark:text-orange-300',
    },
    {
        label: 'Member',
        points: 0,
        style: 'text-slate-400 dark:text-slate-500',
    },
];

export default function CustomersIndex({ customers, filters }: Props) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [loadingCustomerId, setLoadingCustomerId] = useState<number | null>(
        null,
    );
    const openingChat = useRef(false);

    useEffect(() => {
        setSearchTerm(filters?.search || '');
    }, [filters?.search]);

    const paginationLinks =
        customers.meta?.links ||
        (Array.isArray(customers.links) ? customers.links : []);
    const totalCount = customers.meta?.total ?? customers.total;
    const fromCount = customers.meta?.from ?? customers.from ?? 0;
    const toCount = customers.meta?.to ?? customers.to ?? 0;

    const handleSearchChange = (newVal: string) => {
        setSearchTerm(newVal);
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

    const handleOpenChat = async (customer: CustomerItem) => {
        if (openingChat.current) return;

        openingChat.current = true;
        setLoadingCustomerId(customer.id);

        try {
            const conversation = await startConversation(customer.id);
            router.visit(showChat.get(conversation.id), {
                onFinish: () => {
                    openingChat.current = false;
                    setLoadingCustomerId(null);
                },
            });
        } catch (error) {
            openingChat.current = false;
            setLoadingCustomerId(null);
            gooeyToast.error('Could not open conversation', {
                description:
                    error instanceof Error
                        ? error.message
                        : 'Please try again.',
            });
        }
    };

    return (
        <>
            <Head title="Customer Directory" />

            <div className="space-y-4 p-3 sm:space-y-6 sm:p-6 lg:p-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                <Users className="size-4" />
                            </span>
                            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Customer Directory
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            View registered customer profiles, laundry loyalty
                            points, and service history for the Holy Spirit
                            branch.
                        </p>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white shadow-xs sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900">
                    <Filterable
                        title="All Customers"
                        total={totalCount}
                        search={{
                            value: searchTerm,
                            onChange: handleSearchChange,
                            onSubmit: handleSearchSubmit,
                            onClear: handleClearSearch,
                            placeholder: 'Search by customer name or email...',
                            className: 'w-full sm:w-72',
                        }}
                    />

                    <DataTable className="min-w-[820px]">
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-4 whitespace-nowrap sm:pl-6">
                                    Customer
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Address & Contact
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Loyalty Medal
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Total Batches
                                </DataTableHead>
                                <DataTableHead className="whitespace-nowrap">
                                    Member Since
                                </DataTableHead>
                                <DataTableHead className="pr-4 text-right whitespace-nowrap sm:pr-6">
                                    Actions
                                </DataTableHead>
                            </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                            {customers.data.length === 0 ? (
                                <DataTableEmpty
                                    colSpan={6}
                                    icon={Users}
                                    message="No customer accounts found."
                                />
                            ) : (
                                customers.data.map((customer) => {
                                    const tier =
                                        LOYALTY_TIERS.find(
                                            (tier) =>
                                                customer.loyalty_points >=
                                                tier.points,
                                        ) ??
                                        LOYALTY_TIERS[LOYALTY_TIERS.length - 1];

                                    return (
                                        <DataTableRow key={customer.id}>
                                            <DataTableCell className="py-2.5 pl-4 whitespace-nowrap sm:py-3 sm:pl-6">
                                                <div className="flex items-center gap-2 sm:gap-2.5">
                                                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-slate-800 to-slate-950 text-[10px] font-black text-white shadow-xs sm:size-8 sm:rounded-xl sm:text-[11px] dark:from-slate-700 dark:to-slate-900">
                                                        {customer.initials}
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                                                            {customer.name}
                                                        </div>
                                                        <div className="text-[10.5px] text-slate-400">
                                                            {customer.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </DataTableCell>

                                            <DataTableCell className="py-2.5 whitespace-nowrap sm:py-3">
                                                <div>
                                                    <div
                                                        className="max-w-xs truncate text-xs font-medium text-slate-800 dark:text-slate-200"
                                                        title={
                                                            customer.address ||
                                                            undefined
                                                        }
                                                    >
                                                        {customer.address ||
                                                            'No address provided'}
                                                    </div>
                                                    <div className="mt-0.5 font-mono text-[10.5px] text-slate-400">
                                                        {customer.phone ||
                                                            'No phone number'}
                                                    </div>
                                                </div>
                                            </DataTableCell>

                                            <DataTableCell className="py-3 whitespace-nowrap sm:py-4">
                                                <div
                                                    className="flex items-center gap-3"
                                                    title={`Queue priority starts at ${customer.loyalty_priority_threshold} points. Medal tiers are visual milestones.`}
                                                >
                                                    <span
                                                        className={`shrink-0 ${tier.style}`}
                                                    >
                                                        <Medal
                                                            aria-hidden="true"
                                                            className="size-6"
                                                            strokeWidth={1.7}
                                                        />
                                                    </span>
                                                    <div>
                                                        <div className="flex items-baseline gap-2">
                                                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                                {tier.label}
                                                            </span>
                                                            <span className="text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                                                                {customer.loyalty_points.toLocaleString()}{' '}
                                                                pts
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </DataTableCell>

                                            <DataTableCell className="py-3 whitespace-nowrap sm:py-4">
                                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-bold whitespace-nowrap text-slate-700 tabular-nums dark:bg-slate-800/80 dark:text-slate-300">
                                                    {customer.bookings_count.toLocaleString()}{' '}
                                                    batches
                                                </span>
                                            </DataTableCell>

                                            <DataTableCell className="py-2.5 text-xs whitespace-nowrap text-slate-500 sm:py-3 dark:text-slate-400">
                                                {customer.created_at_formatted ||
                                                    'Recently'}
                                            </DataTableCell>

                                            <DataTableCell className="py-2.5 pr-4 text-right whitespace-nowrap sm:py-3 sm:pr-6">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleOpenChat(
                                                                customer,
                                                            )
                                                        }
                                                        disabled={
                                                            loadingCustomerId !==
                                                            null
                                                        }
                                                        aria-label={`Message ${customer.name}`}
                                                        aria-busy={
                                                            loadingCustomerId ===
                                                            customer.id
                                                        }
                                                        className="flex size-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] focus-visible:outline-2 focus-visible:outline-sky-500 disabled:cursor-wait disabled:opacity-50 sm:size-8 sm:rounded-xl dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                                                        title={`Message ${customer.name}`}
                                                    >
                                                        {loadingCustomerId ===
                                                        customer.id ? (
                                                            <LoaderCircle
                                                                aria-hidden="true"
                                                                className="size-3.5 animate-spin motion-reduce:animate-none sm:size-4"
                                                            />
                                                        ) : (
                                                            <MessageSquare
                                                                aria-hidden="true"
                                                                className="size-3.5 sm:size-4"
                                                            />
                                                        )}
                                                    </button>
                                                </div>
                                            </DataTableCell>
                                        </DataTableRow>
                                    );
                                })
                            )}
                        </DataTableBody>
                    </DataTable>

                    <Pagination
                        links={paginationLinks}
                        from={fromCount}
                        to={toCount}
                        total={totalCount}
                        itemLabel="customers"
                    />
                </div>
            </div>
        </>
    );
}
