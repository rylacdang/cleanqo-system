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

export interface EmployeeOption {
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

interface NewBookingModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employees: EmployeeOption[];
    customers: CustomerOption[];
    machines: MachineOption[];
    preselectedMachineId?: number | null;
}

export default function NewBookingModal({
    open,
    onOpenChange,
    employees,
    customers,
    machines,
    preselectedMachineId,
}: NewBookingModalProps) {
    const [customerMode, setCustomerMode] = useState<'guest' | 'registered'>(
        'guest',
    );

    const form = useForm({
        customer_id: '' as string | number,
        customer_name: '',
        customer_phone: '',
        service_type: 'drop_off' as 'drop_off' | 'self_service',
        weight_kg: '8.00',
        loads_count: 1,
        assigned_machine_id: (preselectedMachineId
            ? String(preselectedMachineId)
            : '') as string | number,
        assigned_employee_id: '' as string | number,
        payment_status: 'unpaid' as 'unpaid' | 'paid',
        payment_method: 'cash' as 'cash' | 'gcash' | 'maya',
        special_notes: '',
        has_available_slot: true,
    });

    useEffect(() => {
        if (preselectedMachineId) {
            form.setData('assigned_machine_id', String(preselectedMachineId));
        }
    }, [preselectedMachineId]);

    // When switching to self-service, automatically clear assigned employee
    const handleServiceTypeChange = (type: 'drop_off' | 'self_service') => {
        form.setData((prev) => ({
            ...prev,
            service_type: type,
            assigned_employee_id:
                type === 'self_service' ? '' : prev.assigned_employee_id,
        }));
    };

    // Available machine count
    const availableMachines = useMemo(() => {
        return machines.filter((m) => m.status === 'available');
    }, [machines]);

    // Load multiplier & pricing calculation
    const currentWeight = parseFloat(form.data.weight_kg) || 8.0;
    const computedLoads = Math.max(1, Math.ceil(currentWeight / 8.0));
    const pricePerLoad = form.data.service_type === 'drop_off' ? 275.0 : 160.0;
    const computedTotal = computedLoads * pricePerLoad;

    // Turnaround time display logic based on current hour
    const nowHour = new Date().getHours();
    const isMorningIntake = nowHour < 12;

    const turnaroundDisplay = useMemo(() => {
        if (form.data.service_type === 'self_service') {
            return {
                icon: Zap,
                iconColor: 'text-[#01B5E5]',
                iconBg: 'bg-sky-500/10 dark:bg-sky-500/20',
                title: 'Immediate While-You-Wait (~77 mins)',
                subtitle:
                    'Combo wash and high-speed dry cycle on selected bay.',
                badge: 'DIY Immediate',
                badgeClass:
                    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
            };
        }

        if (isMorningIntake) {
            return {
                icon: Sun,
                iconColor: 'text-amber-500',
                iconBg: 'bg-amber-500/10 dark:bg-amber-500/20',
                title: 'Same-Day Afternoon Pickup (4:30 PM)',
                subtitle:
                    'Dropped off before 12:00 PM. Ready for pickup before shop close.',
                badge: 'Same-Day Schedule',
                badgeClass:
                    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
            };
        }

        return {
            icon: Moon,
            iconColor: 'text-indigo-500',
            iconBg: 'bg-indigo-500/10 dark:bg-indigo-500/20',
            title: 'Next-Day Morning Pickup (10:30 AM)',
            subtitle:
                'Dropped off after 12:00 PM. Washed, dried, folded and packed next morning.',
            badge: 'Next-Day Schedule',
            badgeClass:
                'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
        };
    }, [form.data.service_type, isMorningIntake]);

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
            description="Record walk-in customer laundry, select service type, calculate pricing, and allocate a machine bay."
            maxWidth="2xl"
        >
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                {/* Service Type Selection Cards */}
                <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Select Service Type{' '}
                        <span className="text-rose-500">*</span>
                    </Label>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {/* Drop-off Card */}
                        <button
                            type="button"
                            onClick={() => handleServiceTypeChange('drop_off')}
                            className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                                form.data.service_type === 'drop_off'
                                    ? 'border-[#01B5E5] bg-sky-500/5 ring-2 ring-[#01B5E5]/20'
                                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-100/60 dark:border-slate-800 dark:bg-slate-800/60'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="flex size-7 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                                    <Sparkles className="size-4" />
                                </span>
                                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                    ₱275.00 / load
                                </span>
                            </div>
                            <span className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                                Drop-off Full Service
                            </span>
                            <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                Staff handles Wash, Dry & Fold. Leave laundry at
                                the counter immediately.
                            </span>
                        </button>

                        {/* Self-Service Card */}
                        <button
                            type="button"
                            onClick={() =>
                                handleServiceTypeChange('self_service')
                            }
                            className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                                form.data.service_type === 'self_service'
                                    ? 'border-[#01B5E5] bg-sky-500/5 ring-2 ring-[#01B5E5]/20'
                                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-100/60 dark:border-slate-800 dark:bg-slate-800/60'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="flex size-7 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5]">
                                    <Waves className="size-4" />
                                </span>
                                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-extrabold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                                    ₱160.00 / load
                                </span>
                            </div>
                            <span className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                                Self-Service (DIY)
                            </span>
                            <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                Customer grabs an open machine directly and runs
                                the wash & dry cycle (~77m).
                            </span>
                        </button>
                    </div>
                </div>

                {/* Full-Width Turnaround Schedule Card (No truncation!) */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex min-w-0 items-center gap-3">
                        <div
                            className={`flex size-9 shrink-0 items-center justify-center rounded-2xl ${turnaroundDisplay.iconBg}`}
                        >
                            <TurnaroundIcon
                                className={`size-4.5 ${turnaroundDisplay.iconColor}`}
                            />
                        </div>
                        <div className="min-w-0">
                            <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                                {turnaroundDisplay.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {turnaroundDisplay.subtitle}
                            </div>
                        </div>
                    </div>
                    <span
                        className={`shrink-0 rounded-full border px-3 py-1 text-xs font-extrabold whitespace-nowrap ${turnaroundDisplay.badgeClass}`}
                    >
                        {turnaroundDisplay.badge}
                    </span>
                </div>

                {/* Customer Information Section */}
                <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/30">
                    <div className="flex items-center justify-between pb-2.5">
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
                        <div className="space-y-1.5">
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
                                    className="h-10 w-full rounded-2xl border border-slate-200 bg-white pr-3 pl-10 text-xs font-medium focus:border-[#01B5E5] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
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
                                        className="h-10 rounded-2xl border-slate-200 bg-white pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-900"
                                        required
                                    />
                                </div>
                                <InputError
                                    message={form.errors.customer_name}
                                />
                            </div>

                            <div className="space-y-1.5">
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
                                        className="h-10 rounded-2xl border-slate-200 bg-white pl-10 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-900"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Machine Bay Slot & Staff Assignment (Perfect Grid Alignment) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* Machine Slot Selector */}
                    <div className="space-y-1.5">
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
                                className="h-10 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pr-3 pl-10 text-xs font-medium focus:border-[#01B5E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800/60 dark:text-white"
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

                    {/* Staff Handler Selector (Disabled & Blocked for Self-Service) */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label
                                htmlFor="assigned_employee"
                                className="text-xs font-bold text-slate-700 dark:text-slate-300"
                            >
                                Assign On-Duty Staff
                            </Label>
                            {form.data.service_type === 'self_service' && (
                                <span className="text-[10px] font-bold text-slate-400">
                                    (Blocked for Self-Service)
                                </span>
                            )}
                        </div>
                        <div className="relative">
                            <UserCheck className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <select
                                id="assigned_employee"
                                value={form.data.assigned_employee_id}
                                onChange={(e) =>
                                    form.setData(
                                        'assigned_employee_id',
                                        e.target.value,
                                    )
                                }
                                disabled={
                                    form.data.service_type === 'self_service'
                                }
                                className={`h-10 w-full rounded-2xl border border-slate-200 pr-3 pl-10 text-xs font-medium focus:border-[#01B5E5] focus:outline-none dark:border-slate-700 ${
                                    form.data.service_type === 'self_service'
                                        ? 'cursor-not-allowed bg-slate-100 text-slate-400 opacity-60 dark:bg-slate-800'
                                        : 'bg-slate-50/50 dark:bg-slate-800/60 dark:text-white'
                                }`}
                            >
                                {form.data.service_type === 'self_service' ? (
                                    <option value="">
                                        Self-Service (Customer Operated)
                                    </option>
                                ) : (
                                    <>
                                        <option value="">
                                            Assign Later / Counter Staff
                                        </option>
                                        {employees.map((emp) => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.name}
                                            </option>
                                        ))}
                                    </>
                                )}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Weight, Loads, and Dynamic Price Calculation */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="weight_kg"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Clothes Weight (kg){' '}
                            <span className="text-rose-500">*</span>
                        </Label>
                        <div className="relative">
                            <Scale className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                id="weight_kg"
                                type="number"
                                step="0.1"
                                min="0.5"
                                max="100"
                                value={form.data.weight_kg}
                                onChange={(e) =>
                                    form.setData('weight_kg', e.target.value)
                                }
                                className="h-10 rounded-2xl border-slate-200 bg-slate-50/50 pl-10 text-xs font-bold focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-800/60"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Calculated Loads
                        </Label>
                        <div className="flex h-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            {computedLoads} Load(s)
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Total Bill
                        </Label>
                        <div className="flex h-10 items-center justify-center rounded-2xl border border-[#01B5E5]/30 bg-sky-500/10 text-xs font-black text-[#01B5E5]">
                            ₱{computedTotal.toFixed(2)}
                        </div>
                    </div>
                </div>

                {/* Special Instructions */}
                <div className="space-y-1.5">
                    <Label
                        htmlFor="special_notes"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Special Laundry Notes (Optional)
                    </Label>
                    <textarea
                        id="special_notes"
                        rows={2}
                        value={form.data.special_notes}
                        onChange={(e) =>
                            form.setData('special_notes', e.target.value)
                        }
                        placeholder="e.g. Separate whites from colored, Downy fabric conditioner..."
                        className="block w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3 text-xs focus:border-[#01B5E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800/60 dark:text-white"
                    />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-2">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={handleClose}
                        className="h-10 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#01B5E5] px-5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md disabled:opacity-50"
                    >
                        {form.processing && (
                            <Spinner className="size-3.5 text-white" />
                        )}
                        <span>Confirm & Create Booking</span>
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}
