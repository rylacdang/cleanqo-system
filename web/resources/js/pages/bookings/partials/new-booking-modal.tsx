import { useOperation } from '@/hooks/use-operation';
import OperationNotice from '@/components/operation-notice';
import { useForm } from '@inertiajs/react';
import { CalendarCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/bookings';
import { isCompatibleMachine } from '@/lib/booking-machines';
import {
    SERVICE_TIERS,
    type CustomerOption,
    type MachineOption,
    type ServiceTypeKey,
    type StaffOption,
    type SupplyOption,
} from '@/types/booking';
import AssignmentSection from './new-booking/assignment-section';
import CustomerIntakeSection from './new-booking/customer-intake-section';
import PaymentScheduleSection from './new-booking/payment-schedule-section';
import ServiceTierSelector from './new-booking/service-tier-selector';
import SuppliesDrawer from './new-booking/supplies-drawer';
import WeightLoadCalculator from './new-booking/weight-load-calculator';

export {
    SERVICE_TIERS,
    type CustomerOption,
    type MachineOption,
    type ServiceTypeKey,
    type StaffOption,
    type SupplyOption,
};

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
    const operation = useOperation();
    const [customerMode, setCustomerMode] = useState<'guest' | 'registered'>(
        'guest',
    );
    const [serviceMode, setServiceMode] = useState<'drop_off' | 'self_service'>(
        'drop_off',
    );
    const [selectedSupplies, setSelectedSupplies] = useState<
        Record<number, number>
    >({});

    const initialMachineId = preselectedMachineId
        ? String(preselectedMachineId)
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
        items: [] as Array<{ supply_id: number; quantity: number }>,
    });

    const compatibleMachines = useMemo(
        () =>
            machines.filter((machine) =>
                isCompatibleMachine(machine, form.data.service_type),
            ),
        [machines, form.data.service_type],
    );
    const availableMachines = useMemo(
        () =>
            compatibleMachines.filter(
                (machine) => machine.status === 'available',
            ),
        [compatibleMachines],
    );

    useEffect(() => {
        if (open) {
            if (preselectedMachineId) {
                const machine = machines.find(
                    (item) => item.id === preselectedMachineId,
                );
                form.setData(
                    'assigned_machine_id',
                    machine?.status === 'available' &&
                        isCompatibleMachine(machine, form.data.service_type)
                        ? String(preselectedMachineId)
                        : '',
                );
            } else {
                form.setData('assigned_machine_id', '');
            }
        }
    }, [open, preselectedMachineId]);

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
            assigned_machine_id: machines.some(
                (machine) =>
                    String(machine.id) === String(prev.assigned_machine_id) &&
                    isCompatibleMachine(machine, type),
            )
                ? prev.assigned_machine_id
                : '',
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
        onOpenChange(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!operation?.is_open) return;
        const formattedItems = Object.entries(selectedSupplies)
            .filter(([, qty]) => qty > 0)
            .map(([idStr, qty]) => ({
                supply_id: Number(idStr),
                quantity: qty,
            }));

        form.transform((data) => ({
            ...data,
            loads_count: computedLoads,
            items: formattedItems,
        }));

        form.post(store.post().url, {
            preserveScroll: true,
            onSuccess: () => {
                handleClose();
            },
        });
    };

    const suppliesError =
        form.errors.items ||
        (form.errors as Record<string, string>)['items.0.quantity'];

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            icon={CalendarCheck}
            title="New Laundry Intake & Booking"
            description="Record walk-in or drop-off laundry, select package, and calculate loads."
            maxWidth="2xl"
            onSubmit={handleSubmit}
            footerClassName="w-full sm:justify-between px-4 py-3 sm:px-6 sm:py-3.5"
            footer={
                <div className="flex w-full flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                    {/* Left: Total Bill Display */}
                    <div className="flex items-center gap-2.5">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                                Total Bill
                            </span>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-lg font-black text-[#01B5E5] sm:text-xl">
                                    ₱{computedTotal.toFixed(2)}
                                </span>
                                <span className="text-[10px] font-medium text-slate-500 sm:text-[11px] dark:text-slate-400">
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
                            className="h-9 rounded-xl px-3.5 text-xs font-bold text-slate-600 hover:bg-slate-100 sm:h-9.5 sm:rounded-2xl sm:px-4 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={!operation?.is_open || form.processing}
                            className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-[#01B5E5] px-4 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-all hover:bg-sky-500 hover:shadow-md disabled:opacity-50 sm:h-9.5 sm:rounded-2xl sm:px-5"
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
            <OperationNotice />
            <fieldset disabled={!operation?.is_open}>
                <div className="space-y-3 pt-0">
                    {/* Fulfillment mode & Service Tier */}
                    <ServiceTierSelector
                        serviceMode={serviceMode}
                        selectedServiceType={form.data.service_type}
                        onModeChange={handleModeChange}
                        onServiceTypeChange={handleServiceTypeChange}
                    />

                    {/* Customer Information Section */}
                    <CustomerIntakeSection
                        customerMode={customerMode}
                        onCustomerModeChange={setCustomerMode}
                        customerId={form.data.customer_id}
                        customerName={form.data.customer_name}
                        customerPhone={form.data.customer_phone}
                        onCustomerSelect={handleCustomerSelect}
                        onCustomerNameChange={(val) =>
                            form.setData('customer_name', val)
                        }
                        onCustomerPhoneChange={(val) =>
                            form.setData('customer_phone', val)
                        }
                        customerOptions={customerOptions}
                        errors={{
                            customer_id: form.errors.customer_id,
                            customer_name: form.errors.customer_name,
                        }}
                    />

                    {/* Weight & Calculated Loads */}
                    <WeightLoadCalculator
                        weightKg={form.data.weight_kg}
                        onWeightChange={(val) => form.setData('weight_kg', val)}
                        computedLoads={computedLoads}
                        pricePerLoad={pricePerLoad}
                    />

                    {/* In-Store Add-On Detergents & Supplies */}
                    <SuppliesDrawer
                        availableSupplies={availableSupplies}
                        selectedSupplies={selectedSupplies}
                        suppliesTotal={suppliesTotal}
                        selectedSuppliesCount={selectedSuppliesCount}
                        onSupplyQuantityChange={handleSupplyQuantityChange}
                        error={suppliesError}
                    />

                    {/* Machine Bay & Staff Allocation */}
                    <AssignmentSection
                        machines={compatibleMachines}
                        availableMachines={availableMachines}
                        selectedMachine={selectedMachine}
                        assignedMachineId={form.data.assigned_machine_id}
                        onMachineChange={(val) =>
                            form.setData('assigned_machine_id', val)
                        }
                        staffOptions={staffOptions}
                        assignedStaffId={form.data.assigned_staff_id}
                        onStaffChange={(val) =>
                            form.setData('assigned_staff_id', val)
                        }
                        serviceMode={serviceMode}
                    />

                    {/* Payment Settlement & Special Notes */}
                    <PaymentScheduleSection
                        paymentStatus={form.data.payment_status}
                        paymentMethod={form.data.payment_method}
                        onPaymentStatusChange={(val) =>
                            form.setData('payment_status', val)
                        }
                        onPaymentMethodChange={(val) =>
                            form.setData('payment_method', val)
                        }
                        specialNotes={form.data.special_notes}
                        onSpecialNotesChange={(val) =>
                            form.setData('special_notes', val)
                        }
                    />
                </div>
            </fieldset>
        </BaseModal>
    );
}
