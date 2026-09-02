import { Head, router } from '@inertiajs/react';
import { Award, MessageSquare, Sparkles, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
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

export interface CustomerItem {
    id: number;
    name: string;
    email: string;
    role: string;
    role_label: string;
    initials: string;
    created_at: string;
    created_at_formatted: string;
}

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

const STATIC_ADDRESSES = [
    '124 Faustino St., Holy Spirit, Quezon City',
    'Block 7 Lot 14 Commonwealth Ave., Quezon City',
    '88 Don Antonio Dr., Batasan Hills, Quezon City',
    '45 Artillery Rd., Holy Spirit, Quezon City',
    '23 Katuparan St., Commonwealth, Quezon City',
    '67 Republic Ave., Holy Spirit, Quezon City',
    '15 San Simon St., Holy Spirit, Quezon City',
    '92 Capitol Homes, Matandang Balara, Quezon City',
];

const STATIC_PHONES = [
    '+63 917 842 1093',
    '+63 928 554 9912',
    '+63 905 321 4478',
    '+63 998 712 3340',
    '+63 919 650 8821',
    '+63 915 229 0045',
    '+63 927 410 7765',
    '+63 908 901 2341',
];

const STATIC_TIERS = [
    {
        label: 'Gold VIP',
        points: 640,
        badgeClass:
            'bg-amber-50 text-amber-700 border border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
        iconClass: 'text-amber-500',
    },
    {
        label: 'Silver',
        points: 280,
        badgeClass:
            'bg-sky-50 text-sky-700 border border-sky-200/70 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40',
        iconClass: 'text-sky-500',
    },
    {
        label: 'Platinum VIP',
        points: 1250,
        badgeClass:
            'bg-purple-50 text-purple-700 border border-purple-200/70 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40',
        iconClass: 'text-purple-500',
    },
    {
        label: 'Bronze',
        points: 95,
        badgeClass:
            'bg-orange-50 text-orange-700 border border-orange-200/70 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/40',
        iconClass: 'text-orange-500',
    },
];

const STATIC_ORDERS = [14, 6, 28, 3, 9, 19, 2, 33];

export default function CustomersIndex({ customers, filters }: Props) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');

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

    const handleOpenChat = (customer: CustomerItem) => {
        // Reserved for future messaging system integration
        console.log(
            'Initiating chat with customer:',
            customer.id,
            customer.name,
        );
    };

    return (
        <>
            <Head title="Customer Directory - Cleanqo" />

            <div className="space-y-6 p-4 sm:p-6 lg:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                                <Users className="size-4" />
                            </span>
                            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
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

                <div className="rounded-3xl border border-slate-100 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <Filterable
                        title="All Customers"
                        total={totalCount}
                        search={{
                            value: searchTerm,
                            onChange: handleSearchChange,
                            onSubmit: handleSearchSubmit,
                            onClear: handleClearSearch,
                            placeholder: 'Search by customer name or email...',
                        }}
                    />

                    <DataTable>
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-6">
                                    Customer
                                </DataTableHead>
                                <DataTableHead>Address & Contact</DataTableHead>
                                <DataTableHead>Loyalty & Rewards</DataTableHead>
                                <DataTableHead>Total Batches</DataTableHead>
                                <DataTableHead>Member Since</DataTableHead>
                                <DataTableHead className="pr-6 text-right">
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
                                    const address =
                                        STATIC_ADDRESSES[
                                            customer.id %
                                                STATIC_ADDRESSES.length
                                        ];
                                    const phone =
                                        STATIC_PHONES[
                                            customer.id % STATIC_PHONES.length
                                        ];
                                    const tier =
                                        STATIC_TIERS[
                                            customer.id % STATIC_TIERS.length
                                        ];
                                    const totalOrders =
                                        STATIC_ORDERS[
                                            customer.id % STATIC_ORDERS.length
                                        ];

                                    return (
                                        <DataTableRow key={customer.id}>
                                            <DataTableCell className="pl-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 text-xs font-black text-white shadow-xs dark:from-slate-700 dark:to-slate-900">
                                                        {customer.initials}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-slate-900 dark:text-white">
                                                            {customer.name}
                                                        </div>
                                                        <div className="text-[11px] text-slate-400">
                                                            {customer.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </DataTableCell>

                                            <DataTableCell>
                                                <div>
                                                    <div className="font-medium text-slate-800 dark:text-slate-200">
                                                        {address}
                                                    </div>
                                                    <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                                                        {phone}
                                                    </div>
                                                </div>
                                            </DataTableCell>

                                            <DataTableCell>
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${tier.badgeClass}`}
                                                    >
                                                        <Award
                                                            className={`size-3 ${tier.iconClass}`}
                                                        />
                                                        <span>
                                                            {tier.label}
                                                        </span>
                                                    </span>
                                                    <span className="flex items-center gap-1 text-xs font-extrabold text-slate-700 dark:text-slate-200">
                                                        <Sparkles className="size-3 text-[#01B5E5]" />
                                                        <span>
                                                            {tier.points.toLocaleString()}{' '}
                                                            pts
                                                        </span>
                                                    </span>
                                                </div>
                                            </DataTableCell>

                                            <DataTableCell>
                                                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                                                    {totalOrders} batches
                                                </span>
                                            </DataTableCell>

                                            <DataTableCell className="text-slate-500 dark:text-slate-400">
                                                {customer.created_at_formatted ||
                                                    'Recently'}
                                            </DataTableCell>

                                            <DataTableCell className="pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleOpenChat(
                                                                customer,
                                                            )
                                                        }
                                                        className="flex size-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                                                        title={`Message ${customer.name}`}
                                                    >
                                                        <MessageSquare className="size-4" />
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
