import * as React from 'react';
import { cn } from '@/lib/utils';

function DataTable({ className, ...props }: React.ComponentProps<'table'>) {
    return (
        <div
            data-slot="data-table-container"
            className="relative w-full overflow-x-auto"
        >
            <table
                data-slot="data-table"
                className={cn('w-full caption-bottom text-xs', className)}
                {...props}
            />
        </div>
    );
}

function DataTableHeader({
    className,
    ...props
}: React.ComponentProps<'thead'>) {
    return (
        <thead
            data-slot="data-table-header"
            className={cn(
                'border-b border-slate-100 bg-slate-50/40 text-[11px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-500',
                className,
            )}
            {...props}
        />
    );
}

function DataTableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
    return (
        <tbody
            data-slot="data-table-body"
            className={cn(
                'divide-y divide-slate-100 dark:divide-slate-800 [&_tr:last-child]:border-0',
                className,
            )}
            {...props}
        />
    );
}

function DataTableFooter({
    className,
    ...props
}: React.ComponentProps<'tfoot'>) {
    return (
        <tfoot
            data-slot="data-table-footer"
            className={cn(
                'border-t border-slate-100 bg-slate-50/50 font-medium dark:border-slate-800 dark:bg-slate-800/50',
                className,
            )}
            {...props}
        />
    );
}

function DataTableRow({ className, ...props }: React.ComponentProps<'tr'>) {
    return (
        <tr
            data-slot="data-table-row"
            className={cn(
                'transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/40',
                className,
            )}
            {...props}
        />
    );
}

function DataTableHead({ className, ...props }: React.ComponentProps<'th'>) {
    return (
        <th
            data-slot="data-table-head"
            className={cn(
                'h-10 px-4 py-3.5 text-left align-middle font-extrabold text-slate-400 dark:text-slate-500 [&:has([role=checkbox])]:pr-0',
                className,
            )}
            {...props}
        />
    );
}

function DataTableCell({ className, ...props }: React.ComponentProps<'td'>) {
    return (
        <td
            data-slot="data-table-cell"
            className={cn(
                'px-4 py-4 align-middle [&:has([role=checkbox])]:pr-0',
                className,
            )}
            {...props}
        />
    );
}

function DataTableEmpty({
    colSpan,
    icon: Icon,
    message = 'No records found.',
    className,
}: {
    colSpan: number;
    icon?: React.ComponentType<{ className?: string }>;
    message?: string;
    className?: string;
}) {
    return (
        <tr data-slot="data-table-empty">
            <td
                colSpan={colSpan}
                className={cn(
                    'py-12 text-center text-slate-400 dark:text-slate-500',
                    className,
                )}
            >
                {Icon && <Icon className="mx-auto size-8 opacity-40" />}
                <p className="mt-2 text-xs font-semibold">{message}</p>
            </td>
        </tr>
    );
}

export default DataTable;

export {
    DataTable,
    DataTableHeader,
    DataTableBody,
    DataTableFooter,
    DataTableRow,
    DataTableHead,
    DataTableCell,
    DataTableEmpty,
};
