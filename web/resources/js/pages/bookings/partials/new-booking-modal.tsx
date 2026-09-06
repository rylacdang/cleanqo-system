import { useForm } from '@inertiajs/react';
import {
    CalendarCheck,
    Cpu,
    Moon,
    Phone,
    Scale,
    Sparkles,
    Sun,
    User,
    UserCheck,
    Waves,
    Wind,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { store } from '@/routes/bookings';
import BaseModal from '@/components/base-modal';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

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
    preselectedMachineId?: number | null;
}

export default function NewBookingModal({
    open,
    onOpenChange,
    staff,
    customers,
    machines,
    preselectedMachineId,
}: NewBookingModalProps) {
    const [customerMode, setCustomerMode] = useState<'guest' | 'registered'>(
        'guest',
    );
    const [serviceMode, setServiceMode] = useState<'drop_off' | 'self_service'>(
        'drop_off',
    );

    const form = useForm({
        customer_id: '' as string | number,
        customer_name: '',
        customer_phone: '',
        service_mode: 'drop_off' as 'drop_off' | 'self_service',
        service_type: 'wash_and_dry_and_fold' as ServiceTypeKey,
        weight_kg: '8.00',
        loads_count: 1,
        assigned_machine_id: (preselectedMachineId
            ? String(preselectedMachineId)
            : '') as string | number,
        assigned_staff_id: '' as string | number,
        payment_status: 'unpaid' as 'unpaid' | 'paid',
        payment_method: 'cash' as 'cash' | 'gcash',
        special_notes: '',
        has_available_slot: true,
    });

    useEffect(() => {
        if (preselectedMachineId) {
            form.setData('assigned_machine_id', String(preselectedMachineId));
        }
    }, [preselectedMachineId]);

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

    const availableMachines = useMemo(() => {
        return machines.filter((m) => m.status === 'available');
    }, [machines]);

    const currentWeight = parseFloat(form.data.weight_kg) || 8.0;
    const computedLoads = Math.max(1, Math.ceil(currentWeight / 8.0));
    const selectedTier =
        SERVICE_TIERS.find((t) => t.key === form.data.service_type) ||
        SERVICE_TIERS[3];
    const pricePerLoad = selectedTier.price;
    const computedTotal = computedLoads * pricePerLoad;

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
        const custId = parseInt(customerIdStr, 10);
        form.setData((prev) => {
            const found = customers.find((c) => c.id === custId);
            return {
                ...prev,
                customer_id: custId,
                customer_name: found ? found.name : prev.customer_name,
            };
        });
    };

    const handleClose = () => {
        form.reset();
        form.clearErrors();
        onOpenChange(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.setData('loads_count', computedLoads);
        form.setData('has_available_slot', availableMachines.length > 0);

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
            description="Record walk-in or drop-off laundry, select package, and allocate machine bay."
            maxWidth="2xl"
            onSubmit={handleSubmit}
            footer={
                <>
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
                        <span>Confirm & Create Booking</span>
                    </Button>
                </>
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
                <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {serviceMode === 'drop_off'
                            ? 'Drop-off Service Package'
                            : 'Machine Cycle Option'}{' '}
                        <span className="text-rose-500">*</span>
                    </Label>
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

                {/* Turnaround schedule card */}
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex min-w-0 items-center gap-2">
                        <div
                            className={`flex size-6 shrink-0 items-center justify-center rounded-lg ${turnaroundDisplay.iconBg}`}
                        >
                            <TurnaroundIcon
                                className={`size-3.5 ${turnaroundDisplay.iconColor}`}
                            />
                        </div>
                        <div className="min-w-0 truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                            {turnaroundDisplay.title}
                        </div>
                    </div>
                    <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${turnaroundDisplay.badgeClass}`}
                    >
                        {turnaroundDisplay.badge}
                    </span>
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
                                onClick={() => setCustomerMode('guest')}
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
                            <div className="relative">
                                <User className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                                <select
                                    id="registered_cust"
                                    value={form.data.customer_id}
                                    onChange={(e) =>
                                        handleCustomerSelect(e.target.value)
                                    }
                                    className="h-9.5 w-full rounded-2xl border border-slate-200 bg-white pr-3 pl-10 text-xs font-medium focus:border-[#01B5E5] focus:ring-2 focus:ring-[#01B5E5]/30 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                >
                                    <option value="">
                                        Choose registered customer
                                    </option>
                                    {customers.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name} ({c.email})
                                        </option>
                                    ))}
                                </select>
                            </div>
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

                {/* Machine Bay Slot & Staff Assignment */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {/* Machine Slot Selector */}
                    <div className="space-y-1">
                        <Label
                            htmlFor="assigned_machine"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Machine Bay Slot
                        </Label>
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
                                className="h-9.5 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pr-3 pl-10 text-xs font-medium focus:border-[#01B5E5] focus:ring-2 focus:ring-[#01B5E5]/30 focus:outline-none dark:border-slate-700 dark:bg-slate-800/60 dark:text-white"
                            >
                                <option value="">Queue / Assign Later</option>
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
                        <div className="relative">
                            <UserCheck className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <select
                                id="assigned_staff"
                                value={form.data.assigned_staff_id}
                                onChange={(e) =>
                                    form.setData(
                                        'assigned_staff_id',
                                        e.target.value,
                                    )
                                }
                                disabled={serviceMode === 'self_service'}
                                className={`h-9.5 w-full rounded-2xl border border-slate-200 pr-3 pl-10 text-xs font-medium focus:border-[#01B5E5] focus:ring-2 focus:ring-[#01B5E5]/30 focus:outline-none dark:border-slate-700 ${
                                    serviceMode === 'self_service'
                                        ? 'cursor-not-allowed bg-slate-100 text-slate-400 opacity-60 dark:bg-slate-800'
                                        : 'bg-slate-50/50 dark:bg-slate-800/60 dark:text-white'
                                }`}
                            >
                                {serviceMode === 'self_service' ? (
                                    <option value="">
                                        Self-Service (Customer Operated)
                                    </option>
                                ) : (
                                    <>
                                        <option value="">
                                            Assign Later / Counter Staff
                                        </option>
                                        {staff.map((staffMember) => (
                                            <option
                                                key={staffMember.id}
                                                value={staffMember.id}
                                            >
                                                {staffMember.name}
                                            </option>
                                        ))}
                                    </>
                                )}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Weight, Loads, and Dynamic Price Calculation */}
                <div className="grid grid-cols-3 gap-2.5">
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
                            Calculated Loads
                        </Label>
                        <div className="flex h-9.5 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            {computedLoads} Load (8kg max)
                        </div>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Total Amount
                        </Label>
                        <div className="flex h-9.5 items-center justify-center rounded-2xl border border-[#01B5E5]/30 bg-sky-500/10 text-xs font-black text-[#01B5E5]">
                            ₱{computedTotal.toFixed(2)}
                        </div>
                    </div>
                </div>

                {/* Payment Settlement (Cash & GCash Only) */}
                <div className="space-y-1.5 rounded-2xl border border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/30">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Payment Settlement
                    </Label>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() =>
                                form.setData('payment_status', 'unpaid')
                            }
                            className={`flex h-9 items-center justify-center rounded-xl border text-xs font-black transition-all ${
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
                            className={`flex h-9 items-center justify-center rounded-xl border text-xs font-black transition-all ${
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
                                className={`flex h-8.5 items-center justify-center rounded-xl border text-xs font-black transition-all ${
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
                                className={`flex h-8.5 items-center justify-center rounded-xl border text-xs font-black transition-all ${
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

                {/* Special Instructions (2 rows) */}
                <div className="space-y-1">
                    <Label
                        htmlFor="special_notes"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Special Laundry Notes (Optional)
                    </Label>
                    <Textarea
                        id="special_notes"
                        rows={2}
                        value={form.data.special_notes}
                        onChange={(e) =>
                            form.setData('special_notes', e.target.value)
                        }
                        placeholder="e.g. Separate whites from colored, extra fabric conditioner..."
                        className="min-h-14 resize-none rounded-2xl border-slate-200 bg-slate-50/50 p-2.5 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                    />
                </div>
            </div>
        </BaseModal>
    );
}
