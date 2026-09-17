import { useForm } from '@inertiajs/react';
import {
    CalendarCheck,
    ChevronDown,
    ChevronUp,
    Cpu,
    FileText,
    Minus,
    Moon,
    Package,
    Phone,
    Plus,
    Scale,
    Search,
    Sparkles,
    Sun,
    User,
    UserCheck,
    Waves,
    Wind,
    X,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { store } from '@/routes/bookings';
import BaseModal from '@/components/base-modal';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

export interface SupplyOption {
    id: number;
    name: string;
    category: string;
    category_label: string;
    stock: number;
    unit: string;
    unit_price: number;
}

export interface StaffOption {
    id: number;
    name: string;
    email: string;
}

export interface CustomerOption {
    id: number;
    name: string;
    email: string;
}

export interface MachineOption {
    id: number;
    name: string;
    code: string;
    status: string;
    capacity_kg: string | number;
}

export type ServiceTypeKey =
    | 'wash'
    | 'dry'
    | 'wash_and_dry'
    | 'wash_and_dry_and_fold';

export const SERVICE_TIERS = [
    {
        key: 'wash' as ServiceTypeKey,
        label: 'Wash Only',
        description: 'Standard 37-minute cycle.',
        price: 80.0,
        durationMinutes: 37,
        isDropOff: false,
        icon: Waves,
        badgeBg: 'bg-cyan-100 dark:bg-cyan-950',
        badgeText: 'text-cyan-700 dark:text-cyan-300',
    },
    {
        key: 'dry' as ServiceTypeKey,
        label: 'Dry Only',
        description: '40-minute tumble drying.',
        price: 80.0,
        durationMinutes: 40,
        isDropOff: false,
        icon: Wind,
        badgeBg: 'bg-amber-100 dark:bg-amber-950',
        badgeText: 'text-amber-700 dark:text-amber-300',
    },
    {
        key: 'wash_and_dry' as ServiceTypeKey,
        label: 'Wash & Dry',
        description: 'Automated combo wash & dry (~77m).',
        price: 160.0,
        durationMinutes: 77,
        isDropOff: false,
        icon: Zap,
        badgeBg: 'bg-sky-100 dark:bg-sky-950',
        badgeText: 'text-[#01B5E5] dark:text-sky-300',
    },
    {
        key: 'wash_and_dry_and_fold' as ServiceTypeKey,
        label: 'Wash, Dry & Fold',
        description: 'Full staff drop-off service & pack.',
        price: 275.0,
        durationMinutes: 90,
        isDropOff: true,
        icon: Sparkles,
        badgeBg: 'bg-indigo-100 dark:bg-indigo-950',
        badgeText: 'text-indigo-700 dark:text-indigo-300',
    },
];

interface NewBookingModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    staff: StaffOption[];
    customers: CustomerOption[];
    machines: MachineOption[];
    availableSupplies?: SupplyOption[];
    preselectedMachineId?: number | null;
}

export default function NewBookingModal({
    open,
    onOpenChange,
    staff,
    customers,
    machines,
    availableSupplies = [],
    preselectedMachineId,
}: NewBookingModalProps) {
    const [customerMode, setCustomerMode] = useState<'guest' | 'registered'>(
        'guest',
    );
    const [serviceMode, setServiceMode] = useState<'drop_off' | 'self_service'>(
        'drop_off',
    );
    const [selectedSupplies, setSelectedSupplies] = useState<
        Record<number, number>
    >({});
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [suppliesSearchQuery, setSuppliesSearchQuery] = useState('');
    const [isSuppliesExpanded, setIsSuppliesExpanded] = useState(false);
    const [isAllocationExpanded, setIsAllocationExpanded] = useState(true);
    const [isNotesExpanded, setIsNotesExpanded] = useState(false);

    const availableMachines = useMemo(() => {
        return machines.filter((m) => m.status === 'available');
    }, [machines]);

    const firstAvailableMachine = useMemo(() => {
        return machines.find((m) => m.status === 'available');
    }, [machines]);

    const initialMachineId = preselectedMachineId
        ? String(preselectedMachineId)
        : firstAvailableMachine
          ? String(firstAvailableMachine.id)
          : '';

    const form = useForm({
        customer_id: '' as string | number,
        customer_name: '',
        customer_phone: '',
        service_mode: 'drop_off' as 'drop_off' | 'self_service',
        service_type: 'wash_and_dry_and_fold' as ServiceTypeKey,
        weight_kg: '8.00',
        loads_count: 1,
        assigned_machine_id: initialMachineId as string | number,
        assigned_staff_id: '' as string | number,
        payment_status: 'unpaid' as 'unpaid' | 'paid',
        payment_method: 'cash' as 'cash' | 'gcash',
        special_notes: '',
        has_available_slot: true,
        items: [] as Array<{ supply_id: number; quantity: number }>,
    });

    useEffect(() => {
        if (open) {
            setIsAllocationExpanded(true);
            if (preselectedMachineId) {
                form.setData(
                    'assigned_machine_id',
                    String(preselectedMachineId),
                );
            } else {
                const firstAvailable = machines.find(
                    (m) => m.status === 'available',
                );
                form.setData(
                    'assigned_machine_id',
                    firstAvailable ? String(firstAvailable.id) : '',
                );
            }
        }
    }, [open, preselectedMachineId, machines]);

    const handleModeChange = (mode: 'drop_off' | 'self_service') => {
        setServiceMode(mode);
        if (mode === 'drop_off') {
            form.setData((prev) => ({
                ...prev,
                service_mode: 'drop_off',
                service_type: 'wash_and_dry_and_fold',
            }));
        } else {
            form.setData((prev) => ({
                ...prev,
                service_mode: 'self_service',
                service_type: 'wash_and_dry',
                assigned_staff_id: '',
            }));
        }
    };

    const handleServiceTypeChange = (type: ServiceTypeKey) => {
        form.setData((prev) => ({
            ...prev,
            service_type: type,
            assigned_staff_id:
                serviceMode === 'self_service' ? '' : prev.assigned_staff_id,
        }));
    };

    const selectedMachine = useMemo(() => {
        if (!form.data.assigned_machine_id) return null;
        return (
            machines.find(
                (m) => String(m.id) === String(form.data.assigned_machine_id),
            ) || null
        );
    }, [machines, form.data.assigned_machine_id]);

    const staffOptions = useMemo(() => {
        return [
            {
                value: '',
                label: 'Assign Later / Counter Staff',
                description: 'Default intake queue',
            },
            ...staff.map((s) => ({
                value: String(s.id),
                label: s.name,
                description: s.email,
            })),
        ];
    }, [staff]);

    const customerOptions = useMemo(() => {
        return customers.map((c) => ({
            value: String(c.id),
            label: c.name,
            description: c.email,
        }));
    }, [customers]);

    const currentWeight = parseFloat(form.data.weight_kg) || 8.0;
    const computedLoads = Math.max(1, Math.ceil(currentWeight / 8.0));
    const selectedTier =
        SERVICE_TIERS.find((t) => t.key === form.data.service_type) ||
        SERVICE_TIERS[3];
    const pricePerLoad = selectedTier.price;
    const laundryTotal = computedLoads * pricePerLoad;

    const suppliesTotal = useMemo(() => {
        if (!availableSupplies) return 0;
        return Object.entries(selectedSupplies).reduce((sum, [idStr, qty]) => {
            if (qty <= 0) return sum;
            const item = availableSupplies.find((s) => s.id === Number(idStr));
            return sum + (item ? item.unit_price * qty : 0);
        }, 0);
    }, [selectedSupplies, availableSupplies]);

    const selectedSuppliesCount = useMemo(() => {
        return Object.values(selectedSupplies).reduce(
            (sum, qty) => sum + (qty > 0 ? qty : 0),
            0,
        );
    }, [selectedSupplies]);

    const computedTotal = laundryTotal + suppliesTotal;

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

    const handleSupplyQuantityChange = (
        supplyId: number,
        delta: number,
        maxStock: number,
    ) => {
        setSelectedSupplies((prev) => {
            const current = prev[supplyId] || 0;
            const next = Math.max(0, Math.min(maxStock, current + delta));
            if (next === 0) {
                const updated = { ...prev };
                delete updated[supplyId];
                return updated;
            }
            return {
                ...prev,
                [supplyId]: next,
            };
        });
    };

    const nowHour = new Date().getHours();
    const isMorningIntake = nowHour < 12;

    const turnaroundDisplay = useMemo(() => {
        if (serviceMode === 'self_service') {
            if (form.data.service_type === 'wash') {
                return {
                    icon: Waves,
                    iconColor: 'text-cyan-600',
                    iconBg: 'bg-cyan-500/10 dark:bg-cyan-500/20',
                    title: 'Wash Only Cycle (~37 mins)',
                    badge: 'Immediate Cycle',
                    badgeClass:
                        'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800',
                };
            }

            if (form.data.service_type === 'dry') {
                return {
                    icon: Wind,
                    iconColor: 'text-amber-600',
                    iconBg: 'bg-amber-500/10 dark:bg-amber-500/20',
                    title: 'Dry Only Cycle (~40 mins)',
                    badge: 'Immediate Cycle',
                    badgeClass:
                        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
                };
            }

            return {
                icon: Zap,
                iconColor: 'text-[#01B5E5]',
                iconBg: 'bg-sky-500/10 dark:bg-sky-500/20',
                title: 'Immediate While-You-Wait (~77 mins)',
                badge: 'DIY Immediate',
                badgeClass:
                    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
            };
        }

        // Drop-off schedules
        if (isMorningIntake) {
            return {
                icon: Sun,
                iconColor: 'text-amber-500',
                iconBg: 'bg-amber-500/10 dark:bg-amber-500/20',
                title: 'Same-Day Afternoon Pickup (4:30 PM)',
                badge: 'Same-Day Schedule',
                badgeClass:
                    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
            };
        }

        return {
            icon: Moon,
            iconColor: 'text-indigo-500',
            iconBg: 'bg-indigo-500/10 dark:bg-indigo-500/20',
            title: 'Next-Day Morning Pickup (8:00 AM)',
            badge: 'Next-Day Schedule',
            badgeClass:
                'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
        };
    }, [serviceMode, form.data.service_type, isMorningIntake]);

    const handleCustomerSelect = (customerIdStr: string) => {
        if (!customerIdStr) {
            form.setData((prev) => ({
                ...prev,
                customer_id: '',
                customer_name: '',
            }));
            return;
        }
        const custId = parseInt(customerIdStr, 10);
        const found = customers.find((c) => c.id === custId);
        form.setData((prev) => ({
            ...prev,
            customer_id: isNaN(custId) ? '' : custId,
            customer_name: found ? found.name : prev.customer_name,
        }));
    };

    const handleClose = () => {
        form.reset();
        form.clearErrors();
        setSelectedSupplies({});
        setSelectedCategory('all');
        setSuppliesSearchQuery('');
        setIsSuppliesExpanded(false);
        setIsAllocationExpanded(true);
        setIsNotesExpanded(false);
        onOpenChange(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const formattedItems = Object.entries(selectedSupplies)
            .filter(([, qty]) => qty > 0)
            .map(([idStr, qty]) => ({
                supply_id: Number(idStr),
                quantity: qty,
            }));

        form.transform((data) => ({
            ...data,
            loads_count: computedLoads,
            has_available_slot: Boolean(
                data.assigned_machine_id || availableMachines.length > 0,
            ),
            items: formattedItems,
        }));

        form.post(store.post().url, {
            preserveScroll: true,
            onSuccess: () => {
                handleClose();
            },
        });
    };

    const TurnaroundIcon = turnaroundDisplay.icon;

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            icon={CalendarCheck}
            title="New Laundry Intake & Booking"
            description="Record walk-in or drop-off laundry, select package, and calculate loads."
            maxWidth="2xl"
            onSubmit={handleSubmit}
            footerClassName="w-full sm:justify-between py-3 px-6"
            footer={
                <div className="flex w-full flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                    {/* Left: Total Bill Display */}
                    <div className="flex items-center gap-2.5">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                                Total Bill
                            </span>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-xl font-black text-[#01B5E5]">
                                    ₱{computedTotal.toFixed(2)}
                                </span>
                                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                    ({computedLoads} load
                                    {computedLoads > 1 ? 's' : ''}
                                    {suppliesTotal > 0
                                        ? ` + ₱${suppliesTotal.toFixed(2)} add-ons`
                                        : ''}
                                    )
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Action Buttons */}
                    <div className="flex items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={handleClose}
                            className="h-9.5 rounded-2xl px-4 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex h-9.5 items-center gap-2 rounded-2xl bg-[#01B5E5] px-5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md disabled:opacity-50"
                        >
                            {form.processing && (
                                <Spinner className="size-3.5 text-white" />
                            )}
                            <span>Confirm & Create</span>
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-3 pt-0">
                {/* Fulfillment mode segmented tabs */}
                <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Fulfillment Type{' '}
                        <span className="text-rose-500">*</span>
                    </Label>
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100/80 p-1 dark:bg-slate-800/80">
                        <button
                            type="button"
                            onClick={() => handleModeChange('drop_off')}
                            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-black transition-all ${
                                serviceMode === 'drop_off'
                                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                            }`}
                        >
                            <Sparkles className="size-3.5 text-indigo-500" />
                            <span>Drop-off (Full Service)</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleModeChange('self_service')}
                            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-black transition-all ${
                                serviceMode === 'self_service'
                                    ? 'bg-white text-[#01B5E5] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                            }`}
                        >
                            <Waves className="size-3.5 text-[#01B5E5]" />
                            <span>Self-Service (DIY)</span>
                        </button>
                    </div>
                </div>

                {/* Service tier and cycle package */}
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            {serviceMode === 'drop_off'
                                ? 'Drop-off Service Package'
                                : 'Machine Cycle Option'}{' '}
                            <span className="text-rose-500">*</span>
                        </Label>
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            <TurnaroundIcon
                                className={`size-3.5 ${turnaroundDisplay.iconColor}`}
                            />
                            <span>{turnaroundDisplay.title}</span>
                        </div>
                    </div>
                    <div
                        className={
                            serviceMode === 'drop_off'
                                ? 'grid grid-cols-2 gap-2'
                                : 'grid grid-cols-1 gap-2 sm:grid-cols-3'
                        }
                    >
                        {(serviceMode === 'drop_off'
                            ? SERVICE_TIERS
                            : SERVICE_TIERS.filter(
                                  (t) => t.key !== 'wash_and_dry_and_fold',
                              )
                        ).map((tier) => {
                            const isSelected =
                                form.data.service_type === tier.key;
                            const IconComponent = tier.icon;
                            return (
                                <button
                                    key={tier.key}
                                    type="button"
                                    onClick={() =>
                                        handleServiceTypeChange(tier.key)
                                    }
                                    className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 text-left transition-all ${
                                        isSelected
                                            ? 'border-[#01B5E5] bg-sky-500/5 shadow-xs ring-2 ring-[#01B5E5]/20'
                                            : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-100/60 dark:border-slate-800 dark:bg-slate-800/60'
                                    }`}
                                >
                                    <div className="flex min-w-0 items-center gap-2">
                                        <span
                                            className={`flex size-7 shrink-0 items-center justify-center rounded-xl ${tier.badgeBg} ${tier.badgeText}`}
                                        >
                                            <IconComponent className="size-3.5" />
                                        </span>
                                        <div className="min-w-0">
                                            <span className="block truncate text-xs font-black text-slate-900 dark:text-white">
                                                {tier.label}
                                            </span>
                                            <span className="block truncate text-[10px] text-slate-500 dark:text-slate-400">
                                                {tier.description}
                                            </span>
                                        </div>
                                    </div>
                                    <span
                                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black ${tier.badgeBg} ${tier.badgeText}`}
                                    >
                                        ₱{tier.price.toFixed(0)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Customer Information Section */}
                <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/30">
                    <div className="flex items-center justify-between pb-2">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Customer Details{' '}
                            <span className="text-rose-500">*</span>
                        </span>
                        <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-[11px] font-bold dark:border-slate-700 dark:bg-slate-900">
                            <button
                                type="button"
                                onClick={() => {
                                    setCustomerMode('guest');
                                    form.setData((prev) => ({
                                        ...prev,
                                        customer_id: '',
                                    }));
                                }}
                                className={`rounded-lg px-2.5 py-0.5 transition-all ${
                                    customerMode === 'guest'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                                }`}
                            >
                                Walk-in Guest
                            </button>
                            <button
                                type="button"
                                onClick={() => setCustomerMode('registered')}
                                className={`rounded-lg px-2.5 py-0.5 transition-all ${
                                    customerMode === 'registered'
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                                }`}
                            >
                                Registered
                            </button>
                        </div>
                    </div>

                    {customerMode === 'registered' ? (
                        <div className="space-y-1">
                            <Label
                                htmlFor="registered_cust"
                                className="text-xs font-bold text-slate-700 dark:text-slate-300"
                            >
                                Select Customer Account{' '}
                                <span className="text-rose-500">*</span>
                            </Label>
                            <Combobox
                                id="registered_cust"
                                options={customerOptions}
                                value={
                                    form.data.customer_id
                                        ? String(form.data.customer_id)
                                        : ''
                                }
                                onValueChange={handleCustomerSelect}
                                placeholder="Choose registered customer..."
                                searchPlaceholder="Search customer name or email..."
                                emptyText="No registered customer found."
                                icon={User}
                            />
                            <InputError
                                message={
                                    form.errors.customer_id ||
                                    form.errors.customer_name
                                }
                            />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label
                                    htmlFor="guest_name"
                                    className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                >
                                    Customer Name{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <div className="relative">
                                    <User className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                    <Input
                                        id="guest_name"
                                        type="text"
                                        value={form.data.customer_name}
                                        onChange={(e) =>
                                            form.setData(
                                                'customer_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="e.g. Juan Dela Cruz"
                                        className="h-9.5 rounded-2xl border-slate-200 bg-white pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-900"
                                        required
                                    />
                                </div>
                                <InputError
                                    message={form.errors.customer_name}
                                />
                            </div>

                            <div className="space-y-1">
                                <Label
                                    htmlFor="guest_phone"
                                    className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                >
                                    Phone Number
                                </Label>
                                <div className="relative">
                                    <Phone className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                    <Input
                                        id="guest_phone"
                                        type="text"
                                        value={form.data.customer_phone}
                                        onChange={(e) =>
                                            form.setData(
                                                'customer_phone',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="+63 9XX XXX XXXX"
                                        className="h-9.5 rounded-2xl border-slate-200 bg-white pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-900"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Weight & Calculated Loads */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                        <Label
                            htmlFor="weight_kg"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Weight (kg) <span className="text-rose-500">*</span>
                        </Label>
                        <div className="relative">
                            <Scale className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                id="weight_kg"
                                type="number"
                                step="0.1"
                                min="0.5"
                                max="8"
                                value={form.data.weight_kg}
                                onChange={(e) => {
                                    const val = parseFloat(e.target.value);
                                    if (!isNaN(val) && val > 8) {
                                        form.setData('weight_kg', '8.00');
                                    } else {
                                        form.setData(
                                            'weight_kg',
                                            e.target.value,
                                        );
                                    }
                                }}
                                className="h-9.5 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs font-bold focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Calculated Loads & Rate
                        </Label>
                        <div className="flex h-9.5 items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800">
                            <span className="font-extrabold text-slate-800 dark:text-slate-200">
                                {computedLoads} Load
                                {computedLoads > 1 ? 's' : ''} (8kg max)
                            </span>
                            <span className="font-bold text-slate-500 dark:text-slate-400">
                                ₱{pricePerLoad.toFixed(0)}/load
                            </span>
                        </div>
                    </div>
                </div>

                {/* In-Store Add-On Detergents & Supplies (Collapsible Drawer) */}
                {availableSupplies && availableSupplies.length > 0 && (
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 transition-all dark:border-slate-800 dark:bg-slate-800/30">
                        <button
                            type="button"
                            onClick={() =>
                                setIsSuppliesExpanded(!isSuppliesExpanded)
                            }
                            className="flex w-full items-center justify-between p-3 text-left transition-colors hover:bg-slate-100/50 dark:hover:bg-slate-800/50"
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="flex size-7 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5]">
                                    <Package className="size-4" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                            Detergents & In-Store Supplies
                                        </span>
                                        {selectedSuppliesCount > 0 ? (
                                            <span className="rounded-full bg-[#01B5E5] px-2 py-0.5 text-[10px] font-black text-white">
                                                {selectedSuppliesCount} added
                                                (+₱{suppliesTotal.toFixed(2)})
                                            </span>
                                        ) : (
                                            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                                                Optional
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {selectedSuppliesCount > 0
                                            ? 'Click to adjust items or add more'
                                            : 'Offer customer single-use soap, fabcon, or bleach'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                                <span className="text-[11px]">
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
                            <div className="space-y-2.5 border-t border-slate-200/80 p-3 pt-2.5 dark:border-slate-800">
                                {/* Quick Search Input */}
                                <div className="relative">
                                    <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#01B5E5]" />
                                    <Input
                                        type="text"
                                        value={suppliesSearchQuery}
                                        onChange={(e) =>
                                            setSuppliesSearchQuery(
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Search detergent, softener, bleach..."
                                        className="h-9 w-full rounded-2xl border-slate-200 bg-white pr-8 pl-9 text-xs font-medium placeholder:text-slate-400 focus-visible:border-[#01B5E5] focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
                                    />
                                    {suppliesSearchQuery && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSuppliesSearchQuery('')
                                            }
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
                                                onClick={() =>
                                                    setSelectedCategory(cat.key)
                                                }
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
                                            const qty =
                                                selectedSupplies[supply.id] ||
                                                0;
                                            const isSelected = qty > 0;
                                            const isOutOfStock =
                                                supply.stock <= 0;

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
                                                                        : supply.stock <=
                                                                            5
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
                                                                handleSupplyQuantityChange(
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
                                                                qty >=
                                                                    supply.stock
                                                            }
                                                            onClick={() =>
                                                                handleSupplyQuantityChange(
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
                                {form.errors &&
                                    (form.errors.items ||
                                        (form.errors as Record<string, string>)[
                                            'items.0.quantity'
                                        ]) && (
                                        <InputError
                                            message={
                                                form.errors.items ||
                                                (
                                                    form.errors as Record<
                                                        string,
                                                        string
                                                    >
                                                )['items.0.quantity']
                                            }
                                        />
                                    )}
                            </div>
                        )}
                    </div>
                )}

                {/* Machine Bay & Staff Allocation */}
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 transition-all dark:border-slate-800 dark:bg-slate-800/30">
                    <button
                        type="button"
                        onClick={() =>
                            setIsAllocationExpanded(!isAllocationExpanded)
                        }
                        className="flex w-full items-center justify-between p-3 text-left transition-colors hover:bg-slate-100/50 dark:hover:bg-slate-800/50"
                    >
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-7 items-center justify-center rounded-xl bg-slate-200/60 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                <Cpu className="size-4" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                        Machine Bay & Staff Assignment
                                    </span>
                                    {form.data.assigned_machine_id ? (
                                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                                            {selectedMachine
                                                ? `Bay ${selectedMachine.code} Assigned`
                                                : 'Bay Allocated'}
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                            Queued (No Bay Available)
                                        </span>
                                    )}
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {form.data.assigned_machine_id
                                        ? selectedMachine
                                            ? `${selectedMachine.name} (${selectedMachine.code}) ready • ${selectedMachine.capacity_kg}kg capacity`
                                            : 'Specific machine assigned'
                                        : 'No available machine found — booking will be placed in pending queue.'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                            <span className="text-[11px]">
                                {isAllocationExpanded ? 'Hide' : 'Configure'}
                            </span>
                            {isAllocationExpanded ? (
                                <ChevronUp className="size-4" />
                            ) : (
                                <ChevronDown className="size-4" />
                            )}
                        </div>
                    </button>

                    {isAllocationExpanded && (
                        <div className="grid grid-cols-1 gap-2.5 border-t border-slate-200/80 p-3 pt-2.5 sm:grid-cols-2 dark:border-slate-800">
                            {/* Machine Bay Selector */}
                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <Label
                                        htmlFor="assigned_machine"
                                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                    >
                                        Machine Bay Slot
                                    </Label>
                                    {availableMachines.length > 0 ? (
                                        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                            {availableMachines.length} bay
                                            {availableMachines.length > 1
                                                ? 's'
                                                : ''}{' '}
                                            available
                                        </span>
                                    ) : (
                                        <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                            All bays occupied
                                        </span>
                                    )}
                                </div>
                                <div className="relative">
                                    <Cpu className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                    <select
                                        id="assigned_machine"
                                        value={form.data.assigned_machine_id}
                                        onChange={(e) =>
                                            form.setData(
                                                'assigned_machine_id',
                                                e.target.value,
                                            )
                                        }
                                        className="h-9.5 w-full rounded-2xl border border-slate-200 bg-white pr-3 pl-10 text-xs font-medium focus:border-[#01B5E5] focus:ring-2 focus:ring-[#01B5E5]/30 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                    >
                                        <option value="">
                                            {availableMachines.length > 0
                                                ? 'Queue / Assign Later'
                                                : 'Queue (No Machine Available)'}
                                        </option>
                                        {machines.map((m) => (
                                            <option
                                                key={m.id}
                                                value={m.id}
                                                disabled={
                                                    m.status !== 'available' &&
                                                    String(m.id) !==
                                                        String(
                                                            form.data
                                                                .assigned_machine_id,
                                                        )
                                                }
                                            >
                                                {m.code} ({m.name}) —{' '}
                                                {m.status === 'available'
                                                    ? 'Available'
                                                    : `In Use (${m.status})`}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Staff Handler Selector */}
                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <Label
                                        htmlFor="assigned_staff"
                                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                    >
                                        Assign On-Duty Staff
                                    </Label>
                                    {serviceMode === 'self_service' && (
                                        <span className="text-[10px] font-bold text-slate-400">
                                            (Self-Service)
                                        </span>
                                    )}
                                </div>
                                <Combobox
                                    id="assigned_staff"
                                    options={
                                        serviceMode === 'self_service'
                                            ? [
                                                  {
                                                      value: '',
                                                      label: 'Self-Service (Customer Operated)',
                                                      description:
                                                          'Customer handles own cycle',
                                                  },
                                              ]
                                            : staffOptions
                                    }
                                    value={
                                        serviceMode === 'self_service'
                                            ? ''
                                            : form.data.assigned_staff_id
                                    }
                                    onValueChange={(val) =>
                                        form.setData('assigned_staff_id', val)
                                    }
                                    disabled={serviceMode === 'self_service'}
                                    placeholder={
                                        serviceMode === 'self_service'
                                            ? 'Self-Service (Customer Operated)'
                                            : 'Assign Later / Counter Staff'
                                    }
                                    searchPlaceholder="Search staff name or email..."
                                    emptyText="No staff member found."
                                    icon={UserCheck}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Payment Settlement */}
                <div className="space-y-1.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/30">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Payment Settlement
                        </Label>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {form.data.payment_status === 'paid'
                                ? `Settling now via ${form.data.payment_method.toUpperCase()}`
                                : 'Collect payment upon laundry pickup'}
                        </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() =>
                                form.setData('payment_status', 'unpaid')
                            }
                            className={`flex h-8.5 items-center justify-center rounded-xl border text-xs font-black transition-all ${
                                form.data.payment_status === 'unpaid'
                                    ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                            }`}
                        >
                            Pay on Pickup (Unpaid)
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                form.setData('payment_status', 'paid')
                            }
                            className={`flex h-8.5 items-center justify-center rounded-xl border text-xs font-black transition-all ${
                                form.data.payment_status === 'paid'
                                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                            }`}
                        >
                            Paid Now
                        </button>
                    </div>

                    {form.data.payment_status === 'paid' && (
                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                            <button
                                type="button"
                                onClick={() =>
                                    form.setData('payment_method', 'cash')
                                }
                                className={`flex h-8 items-center justify-center rounded-xl border text-xs font-black transition-all ${
                                    form.data.payment_method === 'cash'
                                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                                }`}
                            >
                                Cash
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    form.setData('payment_method', 'gcash')
                                }
                                className={`flex h-8 items-center justify-center rounded-xl border text-xs font-black transition-all ${
                                    form.data.payment_method === 'gcash'
                                        ? 'border-[#01B5E5] bg-[#01B5E5] text-white shadow-xs'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                                }`}
                            >
                                GCash
                            </button>
                        </div>
                    )}
                </div>

                {/* Special Instructions (Collapsible Link) */}
                <div className="pt-0.5">
                    {!isNotesExpanded && !form.data.special_notes ? (
                        <button
                            type="button"
                            onClick={() => setIsNotesExpanded(true)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#01B5E5] dark:text-slate-400"
                        >
                            <FileText className="size-3.5" />
                            <span>+ Add Special Laundry Notes (Optional)</span>
                        </button>
                    ) : (
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <Label
                                    htmlFor="special_notes"
                                    className="text-xs font-bold text-slate-700 dark:text-slate-300"
                                >
                                    Special Laundry Notes (Optional)
                                </Label>
                                <button
                                    type="button"
                                    onClick={() => {
                                        form.setData('special_notes', '');
                                        setIsNotesExpanded(false);
                                    }}
                                    className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                                >
                                    Clear & Close
                                </button>
                            </div>
                            <Textarea
                                id="special_notes"
                                rows={2}
                                value={form.data.special_notes}
                                onChange={(e) =>
                                    form.setData(
                                        'special_notes',
                                        e.target.value,
                                    )
                                }
                                placeholder="e.g. Separate whites from colored, extra fabric conditioner..."
                                className="min-h-14 resize-none rounded-2xl border-slate-200 bg-white p-2.5 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-900"
                            />
                        </div>
                    )}
                </div>
            </div>
        </BaseModal>
    );
}
