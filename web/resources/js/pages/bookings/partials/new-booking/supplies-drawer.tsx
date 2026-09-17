import {
    ChevronDown,
    ChevronUp,
    Minus,
    Package,
    Plus,
    Search,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import type { SupplyOption } from '@/types/booking';

interface SuppliesDrawerProps {
    availableSupplies: SupplyOption[];
    selectedSupplies: Record<number, number>;
    suppliesTotal: number;
    selectedSuppliesCount: number;
    onSupplyQuantityChange: (
        supplyId: number,
        delta: number,
        maxStock: number,
    ) => void;
    error?: string;
}

export default function SuppliesDrawer({
    availableSupplies,
    selectedSupplies,
    suppliesTotal,
    selectedSuppliesCount,
    onSupplyQuantityChange,
    error,
}: SuppliesDrawerProps) {
    const [isSuppliesExpanded, setIsSuppliesExpanded] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [suppliesSearchQuery, setSuppliesSearchQuery] = useState('');

    const categories = useMemo(() => {
        const catMap = new Map<string, string>();
        catMap.set('all', 'All Items');
        (availableSupplies || []).forEach((s) => {
            if (s.category && s.category_label) {
                catMap.set(s.category, s.category_label);
            }
        });
        return Array.from(catMap.entries()).map(([key, label]) => ({
            key,
            label,
        }));
    }, [availableSupplies]);

    const filteredSupplies = useMemo(() => {
        if (!availableSupplies) return [];
        const query = suppliesSearchQuery.toLowerCase().trim();
        return availableSupplies.filter((item) => {
            const matchesCategory =
                selectedCategory === 'all' ||
                item.category === selectedCategory;
            const matchesSearch =
                !query || item.name.toLowerCase().includes(query);
            return matchesCategory && matchesSearch;
        });
    }, [availableSupplies, selectedCategory, suppliesSearchQuery]);

    if (!availableSupplies || availableSupplies.length === 0) {
        return null;
    }

    return (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 transition-all sm:rounded-2xl dark:border-slate-800 dark:bg-slate-800/30">
            <button
                type="button"
                onClick={() => setIsSuppliesExpanded(!isSuppliesExpanded)}
                className="flex w-full items-center justify-between p-2.5 text-left transition-colors hover:bg-slate-100/50 sm:p-3 dark:hover:bg-slate-800/50"
            >
                <div className="flex items-center gap-2.5">
                    <div className="flex size-7 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5]">
                        <Package className="size-4" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-800 sm:text-xs dark:text-slate-200">
                                Detergents & In-Store Supplies
                            </span>
                            {selectedSuppliesCount > 0 ? (
                                <span className="rounded-full bg-[#01B5E5] px-2 py-0.5 text-[10px] font-black text-white">
                                    {selectedSuppliesCount} added (+₱
                                    {suppliesTotal.toFixed(2)})
                                </span>
                            ) : (
                                <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                                    Optional
                                </span>
                            )}
                        </div>
                        <p className="text-[10px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                            {selectedSuppliesCount > 0
                                ? 'Click to adjust items or add more'
                                : 'Offer customer single-use soap, fabcon, or bleach'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500 sm:text-xs dark:text-slate-400">
                    <span className="text-[10px] sm:text-[11px]">
                        {isSuppliesExpanded
                            ? 'Hide'
                            : selectedSuppliesCount > 0
                              ? 'Edit'
                              : 'Add'}
                    </span>
                    {isSuppliesExpanded ? (
                        <ChevronUp className="size-4" />
                    ) : (
                        <ChevronDown className="size-4" />
                    )}
                </div>
            </button>

            {isSuppliesExpanded && (
                <div className="space-y-2.5 border-t border-slate-200/80 p-2.5 pt-2.5 sm:p-3 dark:border-slate-800">
                    {/* Quick Search Input */}
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#01B5E5]" />
                        <Input
                            type="text"
                            value={suppliesSearchQuery}
                            onChange={(e) =>
                                setSuppliesSearchQuery(e.target.value)
                            }
                            placeholder="Search detergent, softener, bleach..."
                            className="h-8.5 w-full rounded-xl border-slate-200 bg-white pr-8 pl-9 text-xs font-medium placeholder:text-slate-400 focus-visible:border-[#01B5E5] focus-visible:ring-[#01B5E5] sm:h-9 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
                        />
                        {suppliesSearchQuery && (
                            <button
                                type="button"
                                onClick={() => setSuppliesSearchQuery('')}
                                className="absolute top-1/2 right-2.5 flex size-4.5 -translate-y-1/2 items-center justify-center rounded-full bg-slate-200 text-slate-500 transition-colors hover:bg-slate-300 hover:text-slate-700 dark:bg-slate-700 dark:text-slate-400 dark:hover:bg-slate-600 dark:hover:text-slate-200"
                                aria-label="Clear search"
                            >
                                <X className="size-3" />
                            </button>
                        )}
                    </div>

                    {/* Category filter pills */}
                    {categories.length > 2 && (
                        <div className="flex flex-wrap items-center gap-1">
                            {categories.map((cat) => (
                                <button
                                    key={cat.key}
                                    type="button"
                                    onClick={() => setSelectedCategory(cat.key)}
                                    className={`rounded-lg px-2.5 py-0.5 text-[10px] font-bold transition-all ${
                                        selectedCategory === cat.key
                                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                                            : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                                    } border border-slate-200/80 dark:border-slate-700`}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Supplies Grid */}
                    {filteredSupplies.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                            {suppliesSearchQuery
                                ? 'No matching supplies found.'
                                : 'No supplies in this category.'}
                        </div>
                    ) : (
                        <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                            {filteredSupplies.map((supply) => {
                                const qty = selectedSupplies[supply.id] || 0;
                                const isSelected = qty > 0;
                                const isOutOfStock = supply.stock <= 0;

                                return (
                                    <div
                                        key={supply.id}
                                        className={`flex items-center justify-between rounded-xl border p-2 transition-all ${
                                            isSelected
                                                ? 'border-[#01B5E5]/80 bg-sky-50/60 dark:border-sky-500/60 dark:bg-sky-950/30'
                                                : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
                                        }`}
                                    >
                                        <div className="min-w-0 flex-1 pr-2">
                                            <div className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                                                {supply.name}
                                            </div>
                                            <div className="flex items-center gap-1.5 pt-0.5 text-[10px]">
                                                <span className="font-black text-[#01B5E5]">
                                                    ₱
                                                    {supply.unit_price.toFixed(
                                                        2,
                                                    )}
                                                </span>
                                                <span className="text-slate-400">
                                                    •
                                                </span>
                                                <span
                                                    className={
                                                        isOutOfStock
                                                            ? 'font-bold text-rose-500'
                                                            : supply.stock <= 5
                                                              ? 'font-bold text-amber-600 dark:text-amber-400'
                                                              : 'text-slate-500 dark:text-slate-400'
                                                    }
                                                >
                                                    {isOutOfStock
                                                        ? 'Out of stock'
                                                        : `${supply.stock} left`}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Stepper Controls */}
                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                disabled={qty <= 0}
                                                onClick={() =>
                                                    onSupplyQuantityChange(
                                                        supply.id,
                                                        -1,
                                                        supply.stock,
                                                    )
                                                }
                                                className="flex size-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-all hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                            >
                                                <Minus className="size-3" />
                                            </button>
                                            <span
                                                className={`w-5 text-center text-xs font-black ${
                                                    isSelected
                                                        ? 'text-[#01B5E5]'
                                                        : 'text-slate-400'
                                                }`}
                                            >
                                                {qty}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={
                                                    isOutOfStock ||
                                                    qty >= supply.stock
                                                }
                                                onClick={() =>
                                                    onSupplyQuantityChange(
                                                        supply.id,
                                                        1,
                                                        supply.stock,
                                                    )
                                                }
                                                className="flex size-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-all hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                            >
                                                <Plus className="size-3" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                    {error && <InputError message={error} />}
                </div>
            )}
        </div>
    );
}
