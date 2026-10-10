import { useEffect } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import { toast } from '@/components/ui/sonner';
import { t } from '@/localization';
import { useAuthStore } from '@/store/use-auth-store';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { getEcho } from '@/utils/echo';

interface BookingStatusNotification {
  customer_id: number;
  booking_id: number;
  booking_code: string;
  status: 'ready_for_pickup' | 'completed';
  service_mode: 'drop_off' | 'self_service';
}

/** Listen across customer screens without replaying old orders as new alerts. */
export function useCustomerBookingNotifications() {
  const userId = useAuthStore((state) => state.user?.id);
  const role = useAuthStore((state) => state.user?.role);
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    if (!userId || role !== 'customer' || !token) return;

    let active = true;
    let release: (() => void) | undefined;
    const seen = new Set<string>();
    const toastIds = new Set<string>();

    const receive = (payload: BookingStatusNotification) => {
      if (
        !active ||
        useAuthStore.getState().token !== token ||
        useAuthStore.getState().user?.id !== userId ||
        payload?.customer_id !== userId ||
        !Number.isInteger(payload.booking_id) ||
        typeof payload.booking_code !== 'string' ||
        !['ready_for_pickup', 'completed'].includes(payload.status)
      )
        return;

      const key = `${userId}:${payload.booking_id}:${payload.status}`;

      if (seen.has(key)) return;

      seen.add(key);

      const oldest = seen.values().next().value;

      if (seen.size > 200 && oldest) seen.delete(oldest);

      const bookings = useCustomerBookingStore.getState();

      useCustomerBookingStore.setState({ lastFetchedAt: {}, detailFetchedAt: {} });
      void bookings
        .loadBookings(
          bookings.loadedKey === 'all' ? undefined : (bookings.loadedKey ?? undefined),
          15,
          { force: true, preservePages: true },
        )
        .catch(() => undefined)
        .then(() => {
          if (!active || useAuthStore.getState().token !== token) return;

          if (useCustomerBookingStore.getState().selectedBooking?.id === payload.booking_id)
            return bookings.loadBooking(payload.booking_id, { force: true });
        })
        .catch(() => undefined);

      if (AppState.currentState !== 'active') return;

      const completed = payload.status === 'completed';
      const selfService = payload.service_mode === 'self_service';
      const id = `booking-notification:${key}`;

      toastIds.add(id);
      toast.success(
        completed
          ? t('Your laundry order is completed!')
          : selfService
            ? t('Your laundry is ready!')
            : t('Your laundry is ready for pickup!'),
        {
          id,
          description: completed
            ? t('Order #{code}: Thank you for choosing CleanQo!', { code: payload.booking_code })
            : selfService
              ? t('Order #{code}: Collect your laundry and finish your session.', {
                  code: payload.booking_code,
                })
              : t('Order #{code}: Pick up your laundry at the counter.', {
                  code: payload.booking_code,
                }),
          duration: 6000,
          onPress: () => {
            if (useAuthStore.getState().user?.id !== userId) return;

            toast.dismiss(id);
            router.push({
              pathname: '/(customer)/laundry/[id]',
              params: { id: payload.booking_id },
            });
          },
          onDismiss: () => toastIds.delete(id),
          onAutoClose: () => toastIds.delete(id),
        },
      );
    };

    void getEcho()
      .then((echo) => {
        if (!active) return;

        const channel = echo.private(`App.Models.User.${userId}`);

        channel.listen('.customer.booking.status.updated', receive);
        release = () => channel.stopListening('.customer.booking.status.updated', receive);
      })
      .catch(() => undefined);

    return () => {
      active = false;
      release?.();
      toastIds.forEach((id) => toast.dismiss(id));
    };
  }, [userId, role, token]);
}
