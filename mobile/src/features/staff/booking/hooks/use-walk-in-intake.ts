import { useTranslation, localizeSystemText } from '@/localization';
import { isValidPhoneNumber, PHONE_NUMBER_ERROR } from '@/utils/phone';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { toast } from '@/components/ui/sonner';
import { machineService } from '@/services/machine';
import { supplyService } from '@/services/supply';
import {
  BookingMachine,
  BookingServiceMode,
  BookingServiceType,
  BookingSupplyOption,
} from '@/types/booking';
import { SERVICE_OPTIONS } from '@/features/shared/booking';
import { isCompatibleMachine } from '@/features/shared/booking/utils/machines';

import { useMeasuredLoads } from '@/features/shared/booking/hooks/use-measured-loads';

export function useWalkInIntake() {
  const { t } = useTranslation();
  const { isMutating, createWalkIn } = useStaffBookingStore(
    useShallow((state) => ({
      isMutating: state.isMutating,
      createWalkIn: state.createWalkIn,
    })),
  );

  const [customerName, setCustomerName] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const customerNameError =
    hasSubmitted && !customerName.trim() ? t('Please enter the customer name.') : undefined;
  const [customerPhone, setCustomerPhone] = useState('');
  const [hasValidatedPhone, setHasValidatedPhone] = useState(false);
  const customerPhoneError =
    (hasSubmitted || hasValidatedPhone) && !isValidPhoneNumber(customerPhone)
      ? t(PHONE_NUMBER_ERROR)
      : undefined;
  const validateCustomerPhone = useCallback(() => {
    setHasValidatedPhone(true);
    return isValidPhoneNumber(customerPhone);
  }, [customerPhone]);
  const [serviceMode, setServiceMode] = useState<BookingServiceMode>('drop_off');
  const measurement = useMeasuredLoads();
  const { weight, setWeight, parsedWeight, validWeight, loadsCount, resetMeasurement } =
    measurement;
  const weightError =
    hasSubmitted && !validWeight ? t('Weight must be between 0.5 and 100 kg.') : undefined;
  const [serviceType, setServiceType] = useState<BookingServiceType>('wash_and_dry_and_fold');

  const handleModeChange = useCallback((mode: BookingServiceMode) => {
    setServiceMode(mode);

    if (mode === 'self_service') {
      setServiceType((type) => (type === 'wash_and_dry_and_fold' ? 'wash_and_dry' : type));
    }
  }, []);

  const availableServiceOptions = useMemo(
    () =>
      SERVICE_OPTIONS.filter(
        (option) => serviceMode !== 'self_service' || option.value !== 'wash_and_dry_and_fold',
      ),
    [serviceMode],
  );

  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'unpaid'>('paid');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'gcash'>('cash');
  const [specialNotes, setSpecialNotes] = useState('');
  const [assignedMachineId, setAssignedMachineId] = useState<number | null>(null);
  const [machines, setMachines] = useState<BookingMachine[]>([]);
  const [isLoadingMachines, setIsLoadingMachines] = useState(false);

  // Supplies & Detergent add-ons state
  const [supplies, setSupplies] = useState<BookingSupplyOption[]>([]);
  const [isLoadingSupplies, setIsLoadingSupplies] = useState(false);
  const [selectedSupplies, setSelectedSupplies] = useState<Record<number, number>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const isAvailableStatus = useCallback(
    (status: string | undefined) => status?.toLowerCase().trim() === 'available',
    [],
  );

  const hasFetchedRef = useRef(false);

  const refreshMachines = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = opts?.silent ?? false;
      // Don't flash loading spinner on silent background refresh when we already have data (keep open animation smooth).
      const shouldShowLoading = !silent || machines.length === 0;

      if (shouldShowLoading) setIsLoadingMachines(true);

      try {
        const list = await machineService.getMachineList();

        setMachines(list);

        // Preserve user selection if still available; otherwise prioritize first available washer, fallback to any available machine.
        setAssignedMachineId((prev) => {
          if (prev !== null && list.some((m) => m.id === prev && isAvailableStatus(m.status))) {
            return prev;
          }

          return null;
        });
      } catch {
        // Fallback gracefully if endpoint is unreachable
      } finally {
        if (shouldShowLoading) setIsLoadingMachines(false);
      }
    },
    [isAvailableStatus, machines.length],
  );

  const refreshSupplies = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = opts?.silent ?? false;
      const shouldShowLoading = !silent || supplies.length === 0;

      if (shouldShowLoading) setIsLoadingSupplies(true);

      try {
        const data = await supplyService.getSupplies();

        setSupplies(Array.isArray(data) ? data : []);
      } catch {
        // Fallback gracefully
      } finally {
        if (shouldShowLoading) setIsLoadingSupplies(false);
      }
    },
    [supplies.length],
  );

  // Lazy initial load — defer until first explicit refresh (modal open) to keep initial screen fast.
  // If hook is used outside modal context, first call will still trigger load via refresh* below.
  const ensureInitialLoad = useCallback(async () => {
    if (hasFetchedRef.current) return;

    hasFetchedRef.current = true;
    await Promise.all([refreshMachines({ silent: false }), refreshSupplies({ silent: false })]);
  }, [refreshMachines, refreshSupplies]);

  useEffect(() => {
    // Don't auto-fetch on mount — wait for modal to request data so "+" opens instantly.
    // Keep effect for cleanup only; initial load now happens via ensureInitialLoad.
    return () => {
      hasFetchedRef.current = false;
    };
  }, []);

  const selectedService = useMemo(
    () => SERVICE_OPTIONS.find((s) => s.value === serviceType) ?? SERVICE_OPTIONS[0],
    [serviceType],
  );

  const categories = useMemo(() => {
    const catMap = new Map<string, string>();

    catMap.set('all', t('All'));
    supplies.forEach((s) => {
      if (s.category && s.category_label) {
        catMap.set(s.category, localizeSystemText(s.category_label));
      }
    });

    return Array.from(catMap.entries()).map(([key, label]) => ({ key, label }));
  }, [supplies, t]);

  const filteredSupplies = useMemo(() => {
    if (selectedCategory === 'all') return supplies;

    return supplies.filter((s) => s.category === selectedCategory);
  }, [supplies, selectedCategory]);

  const updateSupplyQty = useCallback((supplyId: number, delta: number, maxStock: number) => {
    setSelectedSupplies((prev) => {
      const current = prev[supplyId] || 0;
      const next = Math.max(0, Math.min(maxStock, current + delta));

      if (next === 0) {
        const updated = { ...prev };

        delete updated[supplyId];

        return updated;
      }

      return { ...prev, [supplyId]: next };
    });
  }, []);

  const suppliesTotal = useMemo(() => {
    return Object.entries(selectedSupplies).reduce((sum, [idStr, qty]) => {
      if (qty <= 0) return sum;

      const item = supplies.find((s) => s.id === Number(idStr));

      return sum + (item ? item.unit_price * qty : 0);
    }, 0);
  }, [selectedSupplies, supplies]);

  const selectedSuppliesCount = useMemo(() => {
    return Object.values(selectedSupplies).reduce((sum, qty) => sum + (qty > 0 ? qty : 0), 0);
  }, [selectedSupplies]);

  const estimatedTotal = useMemo(() => {
    return loadsCount * selectedService.price + suppliesTotal;
  }, [loadsCount, selectedService, suppliesTotal]);

  const resetForm = useCallback(() => {
    setCustomerName('');
    setHasSubmitted(false);
    setCustomerPhone('');
    setHasValidatedPhone(false);
    setServiceMode('drop_off');
    resetMeasurement();
    setServiceType('wash_and_dry_and_fold');
    setPaymentStatus('paid');
    setPaymentMethod('cash');
    setSpecialNotes('');
    setAssignedMachineId(null);
    setSelectedSupplies({});
    setSelectedCategory('all');
  }, [resetMeasurement]);

  const submitting = useRef(false);

  const submitWalkIn = async (onSuccess: () => void) => {
    if (submitting.current || isMutating) return;
    setHasSubmitted(true);

    const trimmedName = customerName.trim();

    if (!trimmedName) return;

    if (!validateCustomerPhone()) return;

    if (!validWeight) return;

    const formattedItems = Object.entries(selectedSupplies)
      .filter(([, qty]) => qty > 0)
      .map(([idStr, qty]) => ({
        supply_id: Number(idStr),
        quantity: qty,
      }));

    submitting.current = true;

    try {
      const booking = await createWalkIn({
        customer_name: trimmedName,
        customer_phone: customerPhone.trim() || undefined,
        service_type: serviceType,
        service_mode: serviceMode,
        weight_kg: parsedWeight,
        loads_count: loadsCount,
        assigned_machine_id: assignedMachineId || undefined,
        payment_status: paymentStatus,
        payment_method: paymentMethod,
        special_notes: specialNotes.trim() || undefined,
        items: formattedItems.length > 0 ? formattedItems : undefined,
      });

      toast.success(t('Walk-in booking created'), {
        description:
          booking.slot_status === 'queued_waiting'
            ? t("{value1}'s booking will receive the remaining machines automatically.", {
                value1: trimmedName,
              })
            : t("{value1}'s machines have been assigned.", { value1: trimmedName }),
      });
      resetForm();
      onSuccess();
    } catch (err: unknown) {
      toast.error(t('Creation failed'), {
        description:
          useStaffBookingStore.getState().error ??
          (err instanceof Error ? err.message : t('Failed to create booking. Please try again.')),
      });
    } finally {
      submitting.current = false;
    }
  };

  return {
    measurement,
    loadsCount,
    validWeight,
    weightError,
    customerName,
    customerNameError,
    setCustomerName,
    customerPhone,
    customerPhoneError,
    validateCustomerPhone,
    setCustomerPhone,
    serviceMode,
    setServiceMode: handleModeChange,
    availableServiceOptions,
    weight,
    setWeight,
    serviceType,
    setServiceType: (type: BookingServiceType) => {
      setServiceType(type);
      setAssignedMachineId((id) =>
        machines.some((machine) => machine.id === id && isCompatibleMachine(machine, type))
          ? id
          : null,
      );
    },
    paymentStatus,
    setPaymentStatus,
    paymentMethod,
    setPaymentMethod,
    specialNotes,
    setSpecialNotes,
    assignedMachineId,
    setAssignedMachineId,
    machines,
    isLoadingMachines,
    refreshMachines,
    refreshSupplies,
    ensureInitialLoad,
    supplies,
    isLoadingSupplies,
    selectedSupplies,
    selectedSuppliesCount,
    suppliesTotal,
    categories,
    selectedCategory,
    setSelectedCategory,
    filteredSupplies,
    updateSupplyQty,
    parsedWeight,
    selectedService,
    estimatedTotal,
    isMutating,
    resetForm,
    submitWalkIn,
  };
}
