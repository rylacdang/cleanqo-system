import { useTranslation, localizeSystemText } from '@/localization';
import { isValidPhoneNumber, PHONE_NUMBER_ERROR } from '@/utils/phone';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { toast } from '@/components/ui/sonner';
import { supplyService } from '@/services/supply';
import { profileService } from '@/services/profile';
import { useAuthStore } from '@/store/use-auth-store';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { BookingServiceMode, BookingServiceType, BookingSupplyOption } from '@/types/booking';
import { SERVICE_OPTIONS } from '@/features/shared/booking';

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

  const [phoneDraft, setCustomerPhone] = useState<string | null>(null);
  const customerPhone = phoneDraft ?? user?.phone ?? '';
  const [hasValidatedPhone, setHasValidatedPhone] = useState(false);
  const customerPhoneError =
    hasValidatedPhone && !isValidPhoneNumber(customerPhone) ? t(PHONE_NUMBER_ERROR) : undefined;
  const validateCustomerPhone = useCallback(() => {
    setHasValidatedPhone(true);
    return isValidPhoneNumber(customerPhone);
  }, [customerPhone]);
  const isDefaultPhone =
    Boolean(customerPhone.trim()) && customerPhone.trim() === user?.phone?.trim();
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const savingPhone = useRef(false);
  const profileRequest = useRef<Promise<unknown> | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'gcash' | 'maya'>('cash');
  const [specialNotes, setSpecialNotes] = useState('');

  // Supplies & Detergent add-ons state
  const [supplies, setSupplies] = useState<BookingSupplyOption[]>([]);
  const [isLoadingSupplies, setIsLoadingSupplies] = useState(false);
  const [selectedSupplies, setSelectedSupplies] = useState<Record<number, number>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const hasFetchedSuppliesRef = useRef(false);

  const [previousVisibility, setPreviousVisibility] = useState(props?.visible);

  if (props?.visible !== previousVisibility) {
    setPreviousVisibility(props?.visible);

    if (props?.visible) {
      setCustomerPhone(null);
      setHasValidatedPhone(false);
    }
  }

  useEffect(() => {
    if (!props?.visible) return;

    let active = true;

    profileRequest.current = profileService.getProfile().catch(() => {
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

  const saveDefaultPhone = useCallback(async () => {
    const phone = customerPhone;
    if (!validateCustomerPhone()) return;

    if (!phone || isDefaultPhone || savingPhone.current || isMutating) return;

    savingPhone.current = true;
    setIsSavingPhone(true);

    const session = useAuthStore.getState();

    try {
      await profileRequest.current;

      const currentSession = useAuthStore.getState();

      if (currentSession.token !== session.token || currentSession.user?.id !== session.user?.id) {
        throw new Error(t('Your session has changed. Please sign in again.'));
      }

      await profileService.updateProfile({ phone });
      toast.success(t('Default phone number saved'));
    } catch (error) {
      toast.error(t('Unable to save phone number'), {
        description: error instanceof Error ? error.message : t('Please try again.'),
      });
    } finally {
      savingPhone.current = false;
      setIsSavingPhone(false);
    }
  }, [customerPhone, isDefaultPhone, isMutating, t, validateCustomerPhone]);

  // Sync if initialServiceType changes when reopening modal with a different card
  const [prevInitialServiceType, setPrevInitialServiceType] = useState(props?.initialServiceType);

  if (props?.initialServiceType && props.initialServiceType !== prevInitialServiceType) {
    setPrevInitialServiceType(props.initialServiceType);
    setServiceType(
      serviceMode === 'self_service' && props.initialServiceType === 'wash_and_dry_and_fold'
        ? 'wash_and_dry'
        : props.initialServiceType,
    );
  }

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

    if (!hasFetchedSuppliesRef.current) {
      hasFetchedSuppliesRef.current = true;
      promises.push(refreshSupplies({ silent: false }));
    }

    await Promise.all(promises);
  }, [refreshSupplies]);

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

  const resetForm = useCallback(() => {
    setCustomerPhone(null);
    setHasValidatedPhone(false);
    setServiceType(props?.initialServiceType ?? 'wash_and_dry_and_fold');
    setServiceMode('drop_off');
    setPaymentMethod('cash');
    setSpecialNotes('');
    setSelectedSupplies({});
    setSelectedCategory('all');
  }, [props?.initialServiceType]);

  const submitting = useRef(false);

  const submitBooking = async (onSuccess: () => void) => {
    if (submitting.current || isMutating || savingPhone.current) return;
    if (!validateCustomerPhone()) return;

    const formattedItems = Object.entries(selectedSupplies)
      .filter(([, qty]) => qty > 0)
      .map(([idStr, qty]) => ({
        supply_id: Number(idStr),
        quantity: qty,
      }));

    submitting.current = true;

    try {
      const newBooking = await createBooking({
        service_type: serviceType,
        service_mode: serviceMode,
        payment_method: paymentMethod,
        special_notes: specialNotes.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
        items: formattedItems.length > 0 ? formattedItems : undefined,
      });

      toast.success(t('Laundry booking submitted!'), {
        description: t('Order #{value1} is awaiting weighing at the shop.', {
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
    } finally {
      submitting.current = false;
    }
  };

  return {
    user,
    serviceType,
    setServiceType,
    serviceMode,
    setServiceMode: handleModeChange,
    availableServiceOptions,
    customerPhone,
    customerPhoneError,
    validateCustomerPhone,
    setCustomerPhone,
    isDefaultPhone,
    isSavingPhone,
    saveDefaultPhone,
    paymentMethod,
    setPaymentMethod,
    specialNotes,
    setSpecialNotes,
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
    selectedService,
    isMutating,
    resetForm,
    submitBooking,
  };
}
