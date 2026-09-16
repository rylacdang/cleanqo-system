import * as React from 'react';
import { Check, ChevronsUpDown, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';

export interface ComboboxOption {
    value: string | number;
    label: string;
    description?: string;
    disabled?: boolean;
    icon?: LucideIcon | React.ComponentType<{ className?: string }>;
}

export interface ComboboxProps {
    options: ComboboxOption[];
    value?: string | number | null;
    onValueChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    disabled?: boolean;
    className?: string;
    triggerClassName?: string;
    popoverClassName?: string;
    icon?: LucideIcon | React.ComponentType<{ className?: string }>;
    id?: string;
}

export function Combobox({
    options,
    value,
    onValueChange,
    placeholder = 'Select an option...',
    searchPlaceholder = 'Search...',
    emptyText = 'No options found.',
    disabled = false,
    className,
    triggerClassName,
    popoverClassName,
    icon: LeadingIcon,
    id,
}: ComboboxProps) {
    const [open, setOpen] = React.useState(false);

    const selectedOption = React.useMemo(() => {
        if (value === undefined || value === null || value === '') return null;
        return (
            options.find(
                (opt) => String(opt.value).toLowerCase() === String(value).toLowerCase(),
            ) || null
        );
    }, [options, value]);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    id={id}
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    disabled={disabled}
                    className={cn(
                        'relative flex h-9.5 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-3 text-xs font-medium transition-all outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-white',
                        LeadingIcon && 'pl-9.5',
                        disabled
                            ? 'cursor-not-allowed bg-slate-100 text-slate-400 opacity-60 dark:bg-slate-800'
                            : 'hover:border-slate-300 focus:border-[#01B5E5] focus:ring-2 focus:ring-[#01B5E5]/30',
                        triggerClassName,
                        className,
                    )}
                >
                    {LeadingIcon && (
                        <LeadingIcon className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                    )}
                    <span
                        className={cn(
                            'block truncate text-left',
                            !selectedOption && 'text-slate-400 dark:text-slate-500',
                        )}
                    >
                        {selectedOption ? selectedOption.label : placeholder}
                    </span>
                    <ChevronsUpDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                </button>
            </PopoverTrigger>
            <PopoverContent
                className={cn(
                    'w-[var(--radix-popover-trigger-width)] min-w-[220px] p-0 rounded-2xl shadow-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
                    popoverClassName,
                )}
                align="start"
            >
                <Command className="w-full">
                    <CommandInput
                        placeholder={searchPlaceholder}
                        className="text-xs"
                    />
                    <CommandList className="max-h-56 p-1">
                        <CommandEmpty className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                            {emptyText}
                        </CommandEmpty>
                        <CommandGroup>
                            {options.map((option, index) => {
                                const isSelected =
                                    String(option.value).toLowerCase() ===
                                    String(value || '').toLowerCase();
                                const OptionIcon = option.icon;

                                return (
                                    <CommandItem
                                        key={`opt-${option.value}-${index}`}
                                        value={`${option.label} ${option.description || ''}`}
                                        disabled={option.disabled}
                                        onSelect={() => {
                                            onValueChange(String(option.value));
                                            setOpen(false);
                                        }}
                                        className={cn(
                                            'flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors',
                                            isSelected
                                                ? 'bg-[#01B5E5]/10 font-bold text-[#01B5E5] dark:bg-sky-950/40 dark:text-sky-300'
                                                : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60',
                                            option.disabled && 'cursor-not-allowed opacity-50',
                                        )}
                                    >
                                        <div className="flex items-center gap-2 truncate">
                                            {OptionIcon && (
                                                <OptionIcon className="size-3.5 shrink-0" />
                                            )}
                                            <div className="truncate">
                                                <div className="truncate font-medium">
                                                    {option.label}
                                                </div>
                                                {option.description && (
                                                    <div className="truncate text-[10px] text-slate-400 font-normal">
                                                        {option.description}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <Check
                                            className={cn(
                                                'ml-2 size-3.5 shrink-0 text-[#01B5E5]',
                                                isSelected ? 'opacity-100' : 'opacity-0',
                                            )}
                                        />
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

export default Combobox;
