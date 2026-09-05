import { useEffect, useMemo, useState } from 'react';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { toast } from '@/components/ui/sonner';
import { bookingService } from '@/services/booking';
import { BookingMachine, BookingServiceType } from '@/types/booking';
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
  const [assignedMachineId, setAssignedMachineId] = useState<number | null>(null);
  const [machines, setMachines] = useState<BookingMachine[]>([]);
  const [isLoadingMachines, setIsLoadingMachines] = useState(true);

  useEffect(() => {
    let isMounted = true;
    bookingService
      .getMachines()
      .then((data) => {
        if (isMounted) {
          const availableMachines = (Array.isArray(data) ? data : []).filter(
            (machine) => machine.status === 'available',
          );

          setMachines(Array.isArray(data) ? data : []);
          setAssignedMachineId(availableMachines[0]?.id ?? null);
        }
      })
      .catch(() => {
        // Fallback gracefully if endpoint is unreachable
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingMachines(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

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
    setAssignedMachineId(machines.find((machine) => machine.status === 'available')?.id ?? null);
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
        service_mode: 'drop_off',
        weight_kg: parsedWeight,
        assigned_machine_id: assignedMachineId || undefined,
        has_available_slot: Boolean(assignedMachineId),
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
    assignedMachineId,
    setAssignedMachineId,
    machines,
    isLoadingMachines,
    parsedWeight,
    selectedService,
    estimatedTotal,
    isMutating,
    resetForm,
    submitWalkIn,
  };
}
