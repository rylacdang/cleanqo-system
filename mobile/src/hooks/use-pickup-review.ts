import { useState } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from '@/localization';
import { operationService } from '@/services/operation';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { useOperationStore } from '@/store/use-operation-store';
import { toast } from '@/components/ui/sonner';
import { Booking } from '@/types/booking';

export function usePickupReview(booking: Booking) {
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(() => {
    const original = booking.estimated_pickup_at
      ? new Date(booking.estimated_pickup_at)
      : new Date();

    return original.getTime() > Date.now() ? original : new Date();
  });
  const enabled = useOperationStore((state) => state.status?.is_open === true);

  const save = async (revise: boolean) => {
    if (!enabled || isSaving) return;

    setIsSaving(true);

    try {
      const updated = await operationService.reviewPickup(
        booking.id,
        revise ? date.toISOString() : undefined,
      );

      useStaffBookingStore.setState((state) => ({
        selectedBooking: state.selectedBooking?.id === updated.id ? updated : state.selectedBooking,
        queue: state.queue.map((item) => (item.id === updated.id ? updated : item)),
      }));
      setEditing(false);
      toast.success(t('Pickup estimate updated'));
    } catch (error: unknown) {
      Alert.alert(
        t('Unable to update operation'),
        error && typeof error === 'object' && 'message' in error
          ? String(error.message)
          : t('Please try again.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return { isSaving, editing, setEditing, date, setDate, enabled, save };
}
