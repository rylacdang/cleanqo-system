import { useTranslation, localizeSystemText } from '@/localization';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { toast } from '@/components/ui/sonner';
import { machineService } from '@/services/machine';
import { supplyService } from '@/services/supply';
import { profileService } from '@/services/profile';
import { useAuthStore } from '@/store/use-auth-store';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import {
  BookingMachine,
  BookingServiceMode,
  BookingServiceType,
  BookingSupplyOption,
} from '@/types/booking';
import { MAX_DRUM_CAPACITY_KG, SERVICE_OPTIONS } from '@/features/shared/booking';
import { isCompatibleMachine } from '@/features/shared/booking/utils/machines';

interface UseCustomerBookingProps {
  initialServiceType?: BookingServiceType;
  visible?: boolean;
}

export function useCustomerBooking(props?: UseCustomerBookingProps) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const { isMutating, createBooking } = useCustomerBookingStore(
    useShallow((state) => ({
      isMutating: state.isMutating,
      createBooking: state.createBooking,
    })),
  );

  const [serviceType, setServiceType] = useState<BookingServiceType>(
    props?.initialServiceType ?? 'wash_and_dry_and_fold',
  );
  const [serviceMode, setServiceMode] = useState<BookingServiceMode>('drop_off');
  const [weight, setWeight] = useState('8');
  const [phoneDraft, setCustomerPhone] = useState<string | null>(null);
  const customerPhone = phoneDraft ?? user?.phone ?? '';
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'gcash' | 'maya'>('cash');
  const [specialNotes, setSpecialNotes] = useState('');

  // Machine selection state
  const [assignedMachineId, setAssignedMachineId] = useState<number | null>(null);
  const [machines, setMachines] = useState<BookingMachine[]>([]);
  const [isLoadingMachines, setIsLoadingMachines] = useState(false);
  const hasFetchedMachinesRef = useRef(false);

  // Supplies & Detergent add-ons state
  const [supplies, setSupplies] = useState<BookingSupplyOption[]>([]);
  const [isLoadingSupplies, setIsLoadingSupplies] = useState(false);
  const [selectedSupplies, setSelectedSupplies] = useState<Record<number, number>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const hasFetchedSuppliesRef = useRef(false);

  const [previousVisibility, setPreviousVisibility] = useState(props?.visible);
  if (props?.visible !== previousVisibility) {
    setPreviousVisibility(props?.visible);
    if (props?.visible) setCustomerPhone(null);
  }

  useEffect(() => {
    if (!props?.visible) return;
    let active = true;
    void profileService.getProfile().catch(() => {
      if (active && !useAuthStore.getState().user?.phone) {
        toast.error(t('Unable to load your phone number'), {
          description: t('You can enter it manually for this booking.'),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [props?.visible, t]);

  const isAvailableStatus = useCallback(
    (status: string | undefined) => status?.toLowerCase().trim() === 'available',
    [],
  );

  // Sync if initialServiceType changes when reopening modal with a different card
  const [prevInitialServiceType, setPrevInitialServiceType] = useState(props?.initialServiceType);
  if (props?.initialServiceType && props.initialServiceType !== prevInitialServiceType) {
    setPrevInitialServiceType(props.initialServiceType);
    setServiceType(props.initialServiceType);
    setAssignedMachineId(null);
  }

  const refreshMachines = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = opts?.silent ?? false;
      const shouldShowLoading = !silent || machines.length === 0;
      if (shouldShowLoading) setIsLoadingMachines(true);
      try {
        const list = await machineService.getMachineList();
        setMachines(list);

        // Keep selection if still valid; otherwise prioritize first available washer, fallback to any available machine
        setAssignedMachineId((prev) => {
          if (prev !== null && list.some((m) => m.id === prev && isAvailableStatus(m.status))) {
            return prev;
          }
          return null;
        });
      } catch (err) {
        console.warn('Failed to load machines:', err);
      } finally {
        if (shouldShowLoading) setIsLoadingMachines(false);
      }
    },
    [isAvailableStatus, machines.length],
  );

  const refreshSupplies = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent ?? false;
    if (!silent) setIsLoadingSupplies(true);
    try {
      const data = await supplyService.getSupplies();
      setSupplies(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load supplies:', err);
    } finally {
      if (!silent) setIsLoadingSupplies(false);
    }
  }, []);

  const ensureInitialDataLoaded = useCallback(async () => {
    const promises: Promise<unknown>[] = [];
    if (!hasFetchedMachinesRef.current) {
      hasFetchedMachinesRef.current = true;
      promises.push(refreshMachines({ silent: false }));
    }
    if (!hasFetchedSuppliesRef.current) {
      hasFetchedSuppliesRef.current = true;
      promises.push(refreshSupplies({ silent: false }));
    }
    await Promise.all(promises);
  }, [refreshMachines, refreshSupplies]);

  const parsedWeight = useMemo(() => {
    const val = parseFloat(weight);
    if (isNaN(val) || val <= 0) return 0;
    return Math.min(val, MAX_DRUM_CAPACITY_KG);
  }, [weight]);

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
    return selectedService.price + suppliesTotal;
  }, [selectedService, suppliesTotal]);

  const resetForm = useCallback(() => {
    setWeight('8');
    setCustomerPhone(null);
    setServiceType(props?.initialServiceType ?? 'wash_and_dry_and_fold');
    setServiceMode('drop_off');
    setAssignedMachineId(null);
    setPaymentMethod('cash');
    setSpecialNotes('');
    setSelectedSupplies({});
    setSelectedCategory('all');
  }, [props?.initialServiceType]);

  const submitBooking = async (onSuccess: () => void) => {
    if (parsedWeight <= 0) {
      toast.error(t('Invalid weight'), {
        description: t('Please provide a valid laundry weight.'),
      });
      return;
    }

    const formattedItems = Object.entries(selectedSupplies)
      .filter(([, qty]) => qty > 0)
      .map(([idStr, qty]) => ({
        supply_id: Number(idStr),
        quantity: qty,
      }));

    try {
      const newBooking = await createBooking({
        service_type: serviceType,
        service_mode: serviceMode,
        weight_kg: parsedWeight,
        loads_count: 1,
        assigned_machine_id: assignedMachineId || undefined,
        payment_method: paymentMethod,
        special_notes: specialNotes.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
        items: formattedItems.length > 0 ? formattedItems : undefined,
      });

      toast.success(t('Laundry booking submitted!'), {
        description:
          newBooking.slot_status === 'queued_waiting'
            ? t('Order #{value1} is waiting for machines. Assignment is automatic.', {
                value1: newBooking.booking_code,
              })
            : serviceMode === 'self_service'
              ? t('Order #{value1}: your machines have been assigned.', {
                  value1: newBooking.booking_code,
                })
              : t('Order #{value1} is scheduled. Drop off your items anytime.', {
                  value1: newBooking.booking_code,
                }),
      });

      resetForm();
      onSuccess();
    } catch (err: unknown) {
      toast.error(t('Booking failed'), {
        description:
          err instanceof Error
            ? err.message
            : t('Unable to complete your booking. Please try again.'),
      });
    }
  };

  return {
    user,
    serviceType,
    setServiceType: (type: BookingServiceType) => {
      setServiceType(type);
      setAssignedMachineId((id) =>
        machines.some((machine) => machine.id === id && isCompatibleMachine(machine, type))
          ? id
          : null,
      );
    },
    serviceMode,
    setServiceMode,
    weight,
    setWeight,
    customerPhone,
    setCustomerPhone,
    paymentMethod,
    setPaymentMethod,
    specialNotes,
    setSpecialNotes,
    assignedMachineId,
    setAssignedMachineId,
    machines,
    isLoadingMachines,
    refreshMachines,
    supplies,
    isLoadingSupplies,
    ensureInitialDataLoaded,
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
    submitBooking,
  };
}
