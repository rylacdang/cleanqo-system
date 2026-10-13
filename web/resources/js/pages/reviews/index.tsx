import { Head, Link, router } from '@inertiajs/react';
import { ArrowUpRight, MessageSquareQuote } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { FilterableSelect, FilterableTitle } from '@/components/filterable';
import Pagination, { type PaginationLink } from '@/components/pagination';
import { index } from '@/routes/reviews';
import { index as bookingsIndex } from '@/routes/bookings';
import type { BookingReviewItem } from '@/types/review';
import ReviewPhotos from './components/review-photos';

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

                <div className="space-y-4">
                    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between gap-2.5 p-3 sm:p-4">
                            <FilterableTitle
                                title="Booking reviews"
                                total={reviews.meta.total}
                                badgeLabel="reviews"
                                className="min-w-0 flex-1 flex-wrap gap-x-2 gap-y-1 [&>span:first-child]:text-xs sm:[&>span:first-child]:text-sm"
                            />
                            <FilterableSelect
                                value={String(filters.rating || 'all')}
                                onValueChange={handleRatingChange}
                                options={RATINGS}
                                placeholder="All ratings"
                                className="h-8.5 w-28 min-w-0 shrink-0 rounded-xl sm:h-9.5 sm:w-auto sm:min-w-36 sm:rounded-2xl"
                            />
                        </div>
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
                    </div>
                    {reviews.data.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-slate-200 px-6 py-16 text-center dark:border-slate-700">
                            <MessageSquareQuote className="size-8 text-slate-300 dark:text-slate-600" />
                            <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
                                {filters.rating || filters.booking_id
                                    ? 'No reviews match these filters.'
                                    : 'Customer reviews will appear here after they rate their laundry.'}
                            </p>
                        </div>
                    ) : (
                        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                            {reviews.data.map((review) => (
                                <ReviewCard key={review.id} review={review} />
                            ))}
                        </div>
                    )}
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

function ReviewCard({ review }: { review: BookingReviewItem }) {
    const getInitials = useInitials();
    const [expanded, setExpanded] = useState(false);
    const comment = review.comment
        ?.split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .join(', ');
    const hasLongComment = Boolean(comment && comment.length > 160);

    return (
        <article className="flex min-h-64 min-w-0 flex-col gap-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs transition-shadow hover:shadow-md motion-reduce:transition-none sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
                <Avatar className="size-11">
                    <AvatarFallback className="bg-sky-50 text-sm font-bold text-[#01B5E5] dark:bg-sky-950">
                        {getInitials(review.customer_name)}
                    </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-bold break-words text-slate-900 dark:text-white">
                        {review.customer_name}
                    </h2>
                    <div
                        className="mt-2 flex items-center gap-1.5"
                        role="img"
                        aria-label={`${review.rating} out of 5 bubbles`}
                    >
                        {[1, 2, 3, 4, 5].map((bubble) => (
                            <span
                                key={bubble}
                                aria-hidden="true"
                                className={`relative size-3.5 shrink-0 rounded-full border ${bubble <= review.rating ? 'border-[#01B5E5] bg-[#01B5E5]' : 'border-slate-200 bg-slate-50 dark:border-slate-600 dark:bg-slate-800'}`}
                            >
                                <span
                                    className={`absolute top-0.5 left-0.5 h-1 w-1.5 -rotate-45 rounded-full ${bubble <= review.rating ? 'bg-white/80' : 'bg-slate-200 dark:bg-slate-600'}`}
                                />
                            </span>
                        ))}
                        <span
                            aria-hidden="true"
                            className="ml-1 text-[11px] font-semibold text-slate-400"
                        >
                            {review.rating}/5
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex-1">
                <p
                    id={`review-comment-${review.id}`}
                    className={`text-sm leading-6 [overflow-wrap:anywhere] text-slate-500 dark:text-slate-400 ${hasLongComment && !expanded ? 'line-clamp-4' : ''}`}
                >
                    {comment ||
                        'This customer left a rating without a comment.'}
                </p>
                {hasLongComment && (
                    <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`review-comment-${review.id}`}
                        onClick={() => setExpanded((current) => !current)}
                        className="mt-2 rounded text-xs font-semibold text-[#01B5E5] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#01B5E5]"
                    >
                        {expanded ? 'Show less' : 'Read more'}
                    </button>
                )}
                <ReviewPhotos images={review.images ?? []} />
            </div>

            <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="min-w-0">
                    <p className="text-[10px] text-slate-400">
                        {review.created_at
                            ? new Date(review.created_at).toLocaleDateString(
                                  'en-PH',
                                  {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric',
                                  },
                              )
                            : '—'}
                    </p>
                    <Link
                        href={bookingsIndex({
                            query: { search: review.booking_code },
                        })}
                        className="mt-1 inline-block rounded font-mono text-[10px] font-semibold break-all text-slate-500 hover:text-[#01B5E5] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#01B5E5] dark:text-slate-400"
                    >
                        {review.booking_code}
                    </Link>
                </div>
                <Link
                    href={bookingsIndex({
                        query: { search: review.booking_code },
                    })}
                    aria-label={`View booking ${review.booking_code}`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-sky-50 hover:text-[#01B5E5] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#01B5E5] dark:hover:bg-sky-950"
                >
                    <ArrowUpRight className="size-5" />
                </Link>
            </div>
        </article>
    );
}
