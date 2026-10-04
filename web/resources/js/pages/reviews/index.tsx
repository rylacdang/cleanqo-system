import { Head, Link, router } from '@inertiajs/react';
import { MessageSquareQuote } from 'lucide-react';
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
import { index } from '@/routes/reviews';
import { index as bookingsIndex } from '@/routes/bookings';
import type { BookingReviewItem } from '@/types/review';

interface Props {
    reviews: {
        data: BookingReviewItem[];
        meta: {
            links: PaginationLink[];
            from: number | null;
            to: number | null;
            total: number;
        };
    };
    filters: {
        rating: string | number | null;
        booking_id: string | number | null;
    };
}

const RATINGS = [
    { value: 'all', label: 'All ratings' },
    ...[5, 4, 3, 2, 1].map((rating) => ({
        value: String(rating),
        label: `${rating}/5`,
    })),
];

export default function ReviewsIndex({ reviews, filters }: Props) {
    const handleRatingChange = (rating: string) => {
        router.get(
            index.url(),
            {
                rating: rating === 'all' ? undefined : rating,
                booking_id: filters.booking_id || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Feedback & Reviews" />
            <div className="space-y-4 p-3 sm:space-y-6 sm:p-6 lg:p-8">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5]">
                            <MessageSquareQuote className="size-4" />
                        </span>
                        <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                            Feedback & Reviews
                        </h1>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                        Customer ratings and feedback from completed laundry
                        bookings.
                    </p>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900">
                    <Filterable
                        title="Booking reviews"
                        total={reviews.meta.total}
                        badgeLabel="reviews"
                        selects={[
                            {
                                value: String(filters.rating || 'all'),
                                onValueChange: handleRatingChange,
                                options: RATINGS,
                                placeholder: 'All ratings',
                            },
                        ]}
                    />
                    {filters.booking_id && (
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-xs text-slate-500 sm:px-6 dark:border-slate-800">
                            <span>
                                Filtered by booking #{filters.booking_id}
                            </span>
                            <Link
                                href={index()}
                                className="font-semibold text-[#01B5E5]"
                            >
                                Clear filter
                            </Link>
                        </div>
                    )}
                    <DataTable>
                        <DataTableHeader>
                            <DataTableRow>
                                <DataTableHead className="pl-4 sm:pl-6">
                                    Customer
                                </DataTableHead>
                                <DataTableHead>Booking</DataTableHead>
                                <DataTableHead>Rating</DataTableHead>
                                <DataTableHead>Feedback</DataTableHead>
                                <DataTableHead className="pr-4 sm:pr-6">
                                    Submitted
                                </DataTableHead>
                            </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                            {reviews.data.length === 0 ? (
                                <DataTableEmpty
                                    colSpan={5}
                                    icon={MessageSquareQuote}
                                    message={
                                        filters.rating
                                            ? 'No reviews match this rating.'
                                            : 'Customer reviews will appear here after they rate their laundry.'
                                    }
                                />
                            ) : (
                                reviews.data.map((review) => (
                                    <DataTableRow key={review.id}>
                                        <DataTableCell className="py-4 pl-4 sm:pl-6">
                                            <span className="font-bold text-slate-800 dark:text-slate-200">
                                                {review.customer_name}
                                            </span>
                                        </DataTableCell>
                                        <DataTableCell>
                                            <Link
                                                href={bookingsIndex({
                                                    query: {
                                                        search: review.booking_code,
                                                    },
                                                })}
                                                className="font-mono text-[11px] font-semibold whitespace-nowrap text-[#01B5E5]"
                                            >
                                                {review.booking_code}
                                            </Link>
                                        </DataTableCell>
                                        <DataTableCell>
                                            <div
                                                className="flex items-center gap-1"
                                                aria-label={`${review.rating} out of 5`}
                                            >
                                                {[1, 2, 3, 4, 5].map(
                                                    (bubble) => (
                                                        <span
                                                            key={bubble}
                                                            aria-hidden
                                                            className={`relative size-4 shrink-0 rounded-full border ${bubble <= review.rating ? 'border-[#01B5E5] bg-[#01B5E5]' : 'border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800'}`}
                                                        >
                                                            <span
                                                                className={`absolute top-0.5 left-0.5 h-1 w-1.5 -rotate-45 rounded-full ${bubble <= review.rating ? 'bg-white/80' : 'bg-slate-200 dark:bg-slate-600'}`}
                                                            />
                                                        </span>
                                                    ),
                                                )}
                                                <span className="ml-1 text-[11px] font-semibold whitespace-nowrap text-slate-500 dark:text-slate-400">
                                                    {review.rating}/5
                                                </span>
                                            </div>
                                        </DataTableCell>
                                        <DataTableCell className="max-w-lg min-w-[220px] py-4">
                                            <p className="text-xs leading-relaxed break-words whitespace-pre-wrap text-slate-600 dark:text-slate-400">
                                                {review.comment ||
                                                    'Rating only'}
                                            </p>
                                        </DataTableCell>
                                        <DataTableCell className="pr-4 text-[11px] whitespace-nowrap text-slate-400 sm:pr-6">
                                            {review.created_at
                                                ? new Date(
                                                      review.created_at,
                                                  ).toLocaleDateString(
                                                      'en-PH',
                                                      {
                                                          month: 'short',
                                                          day: 'numeric',
                                                          year: 'numeric',
                                                      },
                                                  )
                                                : '—'}
                                        </DataTableCell>
                                    </DataTableRow>
                                ))
                            )}
                        </DataTableBody>
                    </DataTable>
                    <Pagination
                        links={reviews.meta.links}
                        from={reviews.meta.from ?? 0}
                        to={reviews.meta.to ?? 0}
                        total={reviews.meta.total}
                        itemLabel="reviews"
                    />
                </div>
            </div>
        </>
    );
}
