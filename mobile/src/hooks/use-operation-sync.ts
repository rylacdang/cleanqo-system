import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { getEcho } from '@/utils/echo';
import { useAuthStore } from '@/store/use-auth-store';
import { useOperationStore } from '@/store/use-operation-store';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { useStaffMachineStore } from '@/store/use-staff-machine-store';
import { OperationStatus } from '@/types/operation';
import { profileService } from '@/services/profile';

export function useOperationSync() {
  const userId = useAuthStore((state) => state.user?.id);
  const role = useAuthStore((state) => state.user?.role);
  const [dataRefresh, setDataRefresh] = useState(0);
  const version = useOperationStore((state) => state.status?.version);

  useEffect(() => {
    useOperationStore.getState().reset();

    if (!userId) return;

    let active = true;
    let release: (() => void) | undefined;

    const refresh = (reloadData = true) => {
      if (!active) return;

      if (reloadData) void profileService.getProfile().catch(() => undefined);

      void useOperationStore
        .getState()
        .refresh()
        .then(() => {
          if (active && reloadData) setDataRefresh((value) => value + 1);
        });
    };

    const reconnect = () => refresh();

    refresh();

    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') refresh(false);
    }, 30000);

    void getEcho()
      .then((echo) => {
        if (!active) return;

        const channel = echo.private('operation');

        channel.listen('.operation.status.changed', (status: OperationStatus) => {
          if (active) useOperationStore.getState().receive(status);

          refresh(false);
        });
        channel.subscribed(reconnect);

        const loyaltyChannelName =
          role === 'staff' || role === 'admin' ? 'bookings.staff' : `App.Models.User.${userId}`;
        const loyaltyChannel = echo.private(loyaltyChannelName);

        const receiveLoyalty = () => {
          if (!active) return;

          void profileService.getProfile().catch(() => undefined);
          setDataRefresh((value) => value + 1);
        };

        loyaltyChannel.listen('.loyalty.points.updated', receiveLoyalty);

        const connection = echo.connector.pusher.connection;

        connection.bind('connected', reconnect);
        release = () => {
          connection.unbind('connected', reconnect);
          loyaltyChannel.stopListening('.loyalty.points.updated', receiveLoyalty);

          if (loyaltyChannelName === 'bookings.staff') echo.leave(loyaltyChannelName);

          echo.leave('operation');
        };
      })
      .catch(() => undefined);

    return () => {
      active = false;
      listener.remove();
      clearInterval(interval);
      release?.();
    };
  }, [userId, role]);

  useEffect(() => {
    if (!userId || version === undefined) return;

    const staff = useStaffBookingStore.getState();
    const customer = useCustomerBookingStore.getState();

    useStaffBookingStore.setState({ lastQueueFetchedAt: null, detailFetchedAt: {} });
    useCustomerBookingStore.setState({ lastFetchedAt: {}, detailFetchedAt: {} });
    useStaffMachineStore.setState({ lastFetchedAt: null });

    if (role === 'staff' || role === 'admin') {
      void staff.loadQueue(15, { force: true, preservePages: true }).catch(() => undefined);
      void useStaffMachineStore
        .getState()
        .loadMachines({ force: true, silent: true })
        .catch(() => undefined);

      if (staff.selectedBooking)
        void staff.loadBooking(staff.selectedBooking.id, { force: true }).catch(() => undefined);
    } else {
      void customer
        .loadBookings(
          customer.loadedKey === 'all' ? undefined : (customer.loadedKey ?? undefined),
          15,
          { force: true, preservePages: true },
        )
        .catch(() => undefined);

      if (customer.selectedBooking)
        void customer
          .loadBooking(customer.selectedBooking.id, { force: true })
          .catch(() => undefined);
    }
  }, [version, dataRefresh, userId, role]);
}
