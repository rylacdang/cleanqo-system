import { useMemo, useState } from 'react';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { toast } from '@/components/ui/sonner';
import { BookingServiceType } from '@/types/booking';
import { MAX_DRUM_CAPACITY_KG, SERVICE_OPTIONS } from '../constants/bookings';

export function useWalkInIntake() {
  const { isMutating, createWalkIn } = useStaffBookingStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [weight, setWeight] = useState('8');
  const [serviceType, setServiceType] = useState<BookingServiceType>('wash_and_dry_and_fold');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'unpaid'>('paid');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'gcash'>('cash');
  const [specialNotes, setSpecialNotes] = useState('');

  const parsedWeight = useMemo(() => {
    const val = parseFloat(weight);
    if (isNaN(val) || val <= 0) return 0;
    return Math.min(val, MAX_DRUM_CAPACITY_KG);
  }, [weight]);

  const selectedService = useMemo(
    () => SERVICE_OPTIONS.find((s) => s.value === serviceType) ?? SERVICE_OPTIONS[0],
    [serviceType],
  );

  const estimatedTotal = useMemo(() => {
    return selectedService.price;
  }, [selectedService]);

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setWeight('8');
    setServiceType('wash_and_dry_and_fold');
    setPaymentStatus('paid');
    setPaymentMethod('cash');
    setSpecialNotes('');
  };

  const submitWalkIn = async (onSuccess: () => void) => {
    const trimmedName = customerName.trim();
    if (!trimmedName) {
      toast.error('Missing customer name', { description: 'Please enter the customer name.' });
      return;
    }

    if (parsedWeight <= 0) {
      toast.error('Invalid weight', { description: 'Please provide a valid weight in kilograms.' });
      return;
    }

    try {
      await createWalkIn({
        customer_name: trimmedName,
        customer_phone: customerPhone.trim() || undefined,
        service_type: serviceType,
        weight_kg: parsedWeight,
        payment_status: paymentStatus,
        payment_method: paymentMethod,
        special_notes: specialNotes.trim() || undefined,
      });

      toast.success('Walk-in booking created', {
        description: `${trimmedName}'s booking is now in the queue.`,
      });
      resetForm();
      onSuccess();
    } catch (err: unknown) {
      toast.error('Creation failed', {
        description:
          err instanceof Error ? err.message : 'Failed to create booking. Please try again.',
      });
    }
  };

  return {
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    weight,
    setWeight,
    serviceType,
    setServiceType,
    paymentStatus,
    setPaymentStatus,
    paymentMethod,
    setPaymentMethod,
    specialNotes,
    setSpecialNotes,
    parsedWeight,
    selectedService,
    estimatedTotal,
    isMutating,
    resetForm,
    submitWalkIn,
  };
}
