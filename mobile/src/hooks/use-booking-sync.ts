import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '@/store/use-auth-store';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { getEcho } from '@/utils/echo';

interface BookingStatusUpdate {
  booking_id: number;
  customer_id: number | null;
}

/** Refresh booking lists and details without showing status toasts. */
export function useBookingSync() {
  const userId = useAuthStore((state) => state.user?.id);
  const role = useAuthStore((state) => state.user?.role);
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    if (!userId || !token || !['customer', 'staff', 'admin'].includes(role ?? '')) return;

    const isStaff = role === 'staff' || role === 'admin';
    let active = true;
    let pending = false;
    let refreshing = false;
    let release: (() => void) | undefined;

    const isCurrentSession = () =>
      active &&
      useAuthStore.getState().token === token &&
      useAuthStore.getState().user?.id === userId;

    const flush = async () => {
      const state = isStaff ? useStaffBookingStore.getState() : useCustomerBookingStore.getState();

      if (
        !isCurrentSession() ||
        !pending ||
        refreshing ||
        state.isLoading ||
        state.isRefreshing ||
        state.isLoadingMore ||
        state.isMutating
      )
        return;

      pending = false;
      refreshing = true;

      try {
        if (isStaff) {
          const bookings = useStaffBookingStore.getState();

          useStaffBookingStore.setState({ lastQueueFetchedAt: null, detailFetchedAt: {} });
          await bookings.loadQueue(15, { force: true, preservePages: true });

          const selected = useStaffBookingStore.getState().selectedBooking;

          if (isCurrentSession() && selected)
            await bookings.loadBooking(selected.id, { force: true });
        } else {
          const bookings = useCustomerBookingStore.getState();

          useCustomerBookingStore.setState({ lastFetchedAt: {}, detailFetchedAt: {} });
          await bookings.loadBookings(
            bookings.loadedKey === 'all' ? undefined : (bookings.loadedKey ?? undefined),
            15,
            { force: true, preservePages: true },
          );

          const selected = useCustomerBookingStore.getState().selectedBooking;

          if (isCurrentSession() && selected)
            await bookings.loadBooking(selected.id, { force: true });
        }
      } catch {
        // The stores retain the request error; reconnecting or resuming retries the sync.
      } finally {
        refreshing = false;
        if (pending && isCurrentSession()) void flush();
      }
    };

    const refresh = () => {
      if (!isCurrentSession()) return;

      pending = true;
      void flush();
    };

    const receive = (payload: BookingStatusUpdate) => {
      if (!Number.isInteger(payload?.booking_id) || (!isStaff && payload.customer_id !== userId))
        return;

      refresh();
    };

    const unsubscribe = isStaff
      ? useStaffBookingStore.subscribe(() => void flush())
      : useCustomerBookingStore.subscribe(() => void flush());
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });

    void getEcho()
      .then((echo) => {
        if (!isCurrentSession()) return;

        const channel = echo.private(isStaff ? 'bookings.staff' : `App.Models.User.${userId}`);

        channel.listen('.booking.status.updated', receive);
        channel.subscribed(refresh);
        release = () => {
          channel.stopListening('.booking.status.updated', receive);
          channel.subscription.unbind('pusher:subscription_succeeded', refresh);
        };
      })
      .catch(() => undefined);

    return () => {
      active = false;
      unsubscribe();
      appState.remove();
      release?.();
    };
  }, [userId, role, token]);
}
