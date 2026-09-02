import { Link } from '@inertiajs/react';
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
                'flex flex-col items-center justify-between gap-3 border-t border-slate-100 p-4 sm:flex-row sm:px-6 dark:border-slate-800',
                className,
            )}
        >
            <span className="text-[11px] text-slate-400">
                Showing {from || 0} to {to || 0} of {total || 0} {itemLabel}
            </span>

            <div className="flex items-center gap-1">
                {linkList.map((link, idx) =>
                    link.url ? (
                        <Link
                            key={idx}
                            href={link.url}
                            prefetch
                            preserveState
                            dangerouslySetInnerHTML={{
                                __html: link.label,
                            }}
                            className={`min-w-8 rounded-xl px-2.5 py-1.5 text-center text-xs font-bold transition-colors ${
                                link.active
                                    ? 'bg-[#01B5E5] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        />
                    ) : (
                        <span
                            key={idx}
                            dangerouslySetInnerHTML={{
                                __html: link.label,
                            }}
                            className="min-w-8 cursor-not-allowed rounded-xl px-2.5 py-1.5 text-center text-xs font-bold text-slate-400 opacity-30 select-none"
                        />
                    ),
                )}
            </div>
        </div>
    );
}
