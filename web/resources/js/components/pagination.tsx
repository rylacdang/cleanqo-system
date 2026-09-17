import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface PaginationProps {
    links?: PaginationLink[] | Record<string, unknown>;
    from?: number;
    to?: number;
    total?: number;
    itemLabel?: string;
    className?: string;
}

export default function Pagination({
    links,
    from = 0,
    to = 0,
    total = 0,
    itemLabel = 'items',
    className,
}: PaginationProps) {
    const linkList: PaginationLink[] = Array.isArray(links) ? links : [];

    if (linkList.length <= 3) {
        return null;
    }

    return (
        <div
            className={cn(
                'flex flex-col items-center justify-between gap-2.5 border-t border-slate-100 p-3 sm:flex-row sm:gap-4 sm:p-4 sm:px-6 dark:border-slate-800',
                className,
            )}
        >
            {(total > 0 || from > 0) && (
                <span className="text-[10.5px] font-medium whitespace-nowrap text-slate-400 sm:text-[11px]">
                    Showing {from || 0} to {to || 0} of {total || 0} {itemLabel}
                </span>
            )}

            <div className="flex max-w-full scrollbar-none items-center justify-center gap-1 overflow-x-auto py-0.5 sm:gap-1.5">
                {linkList.map((link, idx) => {
                    const isPrev =
                        link.label.includes('Previous') ||
                        link.label.includes('&laquo;') ||
                        link.label.includes('«');
                    const isNext =
                        link.label.includes('Next') ||
                        link.label.includes('&raquo;') ||
                        link.label.includes('»');

                    const content = isPrev ? (
                        <>
                            <ChevronLeft className="size-3.5 sm:hidden" />
                            <span className="hidden sm:inline">
                                &laquo; Previous
                            </span>
                        </>
                    ) : isNext ? (
                        <>
                            <span className="hidden sm:inline">
                                Next &raquo;
                            </span>
                            <ChevronRight className="size-3.5 sm:hidden" />
                        </>
                    ) : (
                        <span
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );

                    return link.url ? (
                        <Link
                            key={idx}
                            href={link.url}
                            prefetch
                            preserveState
                            className={`flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg px-1.5 text-[11px] font-bold whitespace-nowrap transition-colors sm:h-8 sm:min-w-8 sm:rounded-xl sm:px-2.5 sm:text-xs ${
                                link.active
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        >
                            {content}
                        </Link>
                    ) : (
                        <span
                            key={idx}
                            className={`flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg px-1.5 text-[11px] font-bold whitespace-nowrap select-none sm:h-8 sm:min-w-8 sm:rounded-xl sm:px-2.5 sm:text-xs ${
                                link.label === '...'
                                    ? 'cursor-default text-slate-400'
                                    : 'cursor-not-allowed text-slate-400 opacity-30'
                            }`}
                        >
                            {content}
                        </span>
                    );
                })}
            </div>
        </div>
    );
}
