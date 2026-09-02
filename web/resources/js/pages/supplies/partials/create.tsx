import { useForm } from '@inertiajs/react';
import { Boxes, PackagePlus } from 'lucide-react';
import { store } from '@/routes/supplies';
import BaseModal from '@/components/base-modal';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';

interface CategoryOption {
    value: string;
    label: string;
}

interface CreateSupplyProps {
    categories: CategoryOption[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const COMMON_UNITS = [
    'bottles',
    'liters',
    'gallons',
    'packs',
    'boxes',
    'pieces',
    'kg',
    'sachets',
];

export default function Create({
    categories,
    open,
    onOpenChange,
}: CreateSupplyProps) {
    const form = useForm({
        name: '',
        category: categories[0]?.value || 'detergent',
        stock: '10',
        unit: 'bottles',
        min_stock_alert: '5',
        unit_price: '0.00',
    });

    const handleClose = () => {
        form.reset();
        form.clearErrors();
        onOpenChange(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.submit(store.post(), {
            preserveScroll: true,
            onSuccess: () => {
                handleClose();
            },
        });
    };

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            icon={PackagePlus}
            title="Add Inventory Item"
            description="Register a new laundry supply or packaging item for stock tracking."
            maxWidth="lg"
        >
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                    <Label
                        htmlFor="supply_name"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Item Name <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                        <Boxes className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            id="supply_name"
                            type="text"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="e.g. Ariel Power Liquid Detergent Pro"
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            required
                        />
                    </div>
                    <InputError message={form.errors.name} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="supply_category"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Category <span className="text-rose-500">*</span>
                        </Label>
                        <Select
                            value={form.data.category}
                            onValueChange={(val) =>
                                form.setData('category', val)
                            }
                        >
                            <SelectTrigger
                                id="supply_category"
                                className="h-10 w-full rounded-2xl border-slate-200 bg-slate-50/50 text-xs focus:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            >
                                <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                                {categories.map((cat) => (
                                    <SelectItem
                                        key={cat.value}
                                        value={cat.value}
                                        className="rounded-xl text-xs"
                                    >
                                        {cat.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.category} />
                    </div>

                    <div className="space-y-1.5">
                        <Label
                            htmlFor="supply_unit"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Unit of Measurement{' '}
                            <span className="text-rose-500">*</span>
                        </Label>
                        <Select
                            value={form.data.unit}
                            onValueChange={(val) => form.setData('unit', val)}
                        >
                            <SelectTrigger
                                id="supply_unit"
                                className="h-10 w-full rounded-2xl border-slate-200 bg-slate-50/50 text-xs focus:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            >
                                <SelectValue placeholder="Select unit" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                                {COMMON_UNITS.map((u) => (
                                    <SelectItem
                                        key={u}
                                        value={u}
                                        className="rounded-xl text-xs capitalize"
                                    >
                                        {u}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.unit} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="supply_stock"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Initial Stock{' '}
                            <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                            id="supply_stock"
                            type="number"
                            min="0"
                            value={form.data.stock}
                            onChange={(e) =>
                                form.setData('stock', e.target.value)
                            }
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            required
                        />
                        <InputError message={form.errors.stock} />
                    </div>

                    <div className="space-y-1.5">
                        <Label
                            htmlFor="supply_min_alert"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Low Stock Alert{' '}
                            <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                            id="supply_min_alert"
                            type="number"
                            min="0"
                            value={form.data.min_stock_alert}
                            onChange={(e) =>
                                form.setData('min_stock_alert', e.target.value)
                            }
                            className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                            required
                        />
                        <InputError message={form.errors.min_stock_alert} />
                    </div>

                    <div className="space-y-1.5">
                        <Label
                            htmlFor="supply_price"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Unit Price (₱){' '}
                            <span className="text-rose-500">*</span>
                        </Label>
                        <div className="relative">
                            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-slate-400 dark:text-slate-500">
                                ₱
                            </span>
                            <Input
                                id="supply_price"
                                type="number"
                                step="0.01"
                                min="0"
                                value={form.data.unit_price}
                                onChange={(e) =>
                                    form.setData('unit_price', e.target.value)
                                }
                                placeholder="0.00"
                                className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-8 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                                required
                            />
                        </div>
                        <InputError message={form.errors.unit_price} />
                    </div>
                </div>

                <div className="mt-6 flex flex-row items-center justify-end gap-2 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleClose}
                        className="h-10 rounded-2xl border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 hover:bg-sky-500"
                    >
                        {form.processing && (
                            <Spinner className="size-3.5 text-white" />
                        )}
                        <span>Add Item</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}

export { Create };
