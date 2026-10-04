import { Pause } from 'lucide-react';
import { useOperation } from '@/hooks/use-operation';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

export default function OperationStatusBadge() {
    const operation = useOperation();

    if (operation?.is_open !== false) return null;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label="Operation paused. Show details"
                    className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-amber-50 px-1.5 py-1 text-[10px] font-semibold text-amber-800 outline-hidden transition-colors hover:bg-amber-100 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/50"
                >
                    <Pause className="size-2.5 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">Paused</span>
                </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="max-w-[calc(100vw-2rem)]">
                <p className="text-sm font-semibold">
                    Operation temporarily closed
                </p>
                <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
                    Booking actions and machine countdowns are paused. Existing
                    bookings and chat remain available.
                </p>
                {operation.closed_at && (
                    <p className="text-muted-foreground mt-3 border-t pt-3 text-xs">
                        Closed since{' '}
                        {new Date(operation.closed_at).toLocaleString()}
                    </p>
                )}
            </PopoverContent>
        </Popover>
    );
}
