import { Search, X } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface FilterOption {
    label: string;
    value: string;
}

export interface FilterableSearchProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit?: (e: FormEvent) => void;
    onClear?: () => void;
    placeholder?: string;
    className?: string;
}

export interface FilterableSelectProps {
    value?: string;
    onValueChange: (value: string) => void;
    options: FilterOption[];
    placeholder?: string;
    className?: string;
}

export interface FilterableTitleProps {
    title: ReactNode;
    total?: number;
    badgeLabel?: string;
    className?: string;
}

export function FilterableTitle({
    title,
    total,
    badgeLabel,
    className,
}: FilterableTitleProps) {
    return (
        <div className={cn('flex items-center gap-2', className)}>
            {typeof title === 'string' ? (
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {title}
                </span>
            ) : (
                title
            )}
            {total !== undefined && (
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-extrabold text-[#01B5E5] dark:bg-sky-950 dark:text-sky-300">
                    {total} {badgeLabel || 'Total'}
                </span>
            )}
        </div>
    );
}

export function FilterableSearch({
    value,
    onChange,
    onSubmit,
    onClear,
    placeholder = 'Search...',
    className,
}: FilterableSearchProps) {
    const handleSubmit = (e: FormEvent) => {
        if (onSubmit) {
            onSubmit(e);
        } else {
            e.preventDefault();
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className={cn('relative w-full sm:w-72', className)}
        >
            <Search className="absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-slate-400" />
            <Input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="h-9 w-full rounded-2xl border-slate-200 bg-slate-50/50 pr-8 pl-9 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
            />
            {value && onClear && (
                <button
                    type="button"
                    onClick={onClear}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                    <X className="size-3.5" />
                </button>
            )}
        </form>
    );
}

export function FilterableSelect({
    value,
    onValueChange,
    options,
    placeholder = 'Select option...',
    className,
}: FilterableSelectProps) {
    return (
        <Select value={value} onValueChange={onValueChange}>
            <SelectTrigger
                className={cn(
                    'h-9 min-w-36 rounded-2xl border-slate-200 bg-slate-50/50 px-3 text-xs font-semibold text-slate-700 focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200',
                    className,
                )}
            >
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-slate-100 bg-white p-1 text-xs shadow-lg dark:border-slate-800 dark:bg-slate-900">
                {options.map((option) => (
                    <SelectItem
                        key={option.value}
                        value={option.value}
                        className="rounded-xl px-3 py-2 text-xs font-semibold focus:bg-sky-50 focus:text-[#01B5E5] dark:focus:bg-sky-950/60 dark:focus:text-sky-300"
                    >
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

export function FilterableActions({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex w-full flex-wrap items-center gap-2.5 sm:w-auto',
                className,
            )}
        >
            {children}
        </div>
    );
}

export interface FilterableProps {
    title?: ReactNode;
    total?: number;
    badgeLabel?: string;
    search?: FilterableSearchProps;
    selects?: FilterableSelectProps[];
    children?: ReactNode;
    className?: string;
}

export default function Filterable({
    title,
    total,
    badgeLabel,
    search,
    selects,
    children,
    className,
}: FilterableProps) {
    return (
        <div
            className={cn(
                'flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-800',
                className,
            )}
        >
            {title && (
                <FilterableTitle
                    title={title}
                    total={total}
                    badgeLabel={badgeLabel}
                />
            )}

            {children ? (
                <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                    {children}
                </div>
            ) : (
                <FilterableActions>
                    {selects?.map((selectProps, idx) => (
                        <FilterableSelect key={idx} {...selectProps} />
                    ))}
                    {search && <FilterableSearch {...search} />}
                </FilterableActions>
            )}
        </div>
    );
}
