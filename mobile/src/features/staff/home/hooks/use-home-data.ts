import { formatPickupDate } from '@/utils/date';
import { t, useTranslation } from '@/localization';
import { useCallback, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useRouter } from 'expo-router';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import { toast } from '@/components/ui/sonner';
import { useAuthStore } from '@/store/use-auth-store';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { useStaffMachineStore } from '@/store/use-staff-machine-store';
import { useChatStore } from '@/store/use-chat-store';
import { Booking, BookingStatus } from '@/types/booking';
import { MachineItem, UpdateMachineStatusPayload } from '@/types/machine';
import {
  STATUS_CONFIG,
  getNextBookingTransition,
  getMachineStartBlockReason,
  nextStatus,
  isWaitingForMachine,
  useMachineAssignmentRefresh,
} from '@/features/shared/booking';

const TURNOVER_PRIORITY: Record<BookingStatus, number> = {
  in_progress: 0,
  washing: 0,
  drying: 0,
  folding: 0,
  assigned: 1,
  pending: 2,
  ready_for_pickup: 3,
  completed: 4,
  cancelled: 5,
};

export function getInitials(name?: string | null): string {
  if (!name) return 'SA';

  const parts = name.trim().split(/\s+/);

  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  return name.slice(0, 2).toUpperCase();
}

function getGreeting(): string {
  const currentHour = new Date().getHours();

  if (currentHour < 12) {
    return t('Good morning');
  }

  if (currentHour < 18) {
    return t('Good afternoon');
  }

  return t('Good evening');
}

/**
 * All live data, derived summaries, and quick-action handlers for the staff home screen.
 * Lightweight by design: first page of the queue + machine monitor, refreshed on focus.
 */
export function useStaffHomeData() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const {
    queue,
    pagination,
    isLoading: isBookingsLoading,
    isMutating: isBookingMutating,
    error: bookingError,
    loadQueue,
    updateStatus: updateBookingStatus,
    clearError: clearBookingError,
    lastQueueFetchedAt,
  } = useStaffBookingStore(
    useShallow((state) => ({
      queue: state.queue,
      pagination: state.pagination,
      isLoading: state.isLoading,
      isMutating: state.isMutating,
      error: state.error,
      loadQueue: state.loadQueue,
      updateStatus: state.updateStatus,
      clearError: state.clearError,
      lastQueueFetchedAt: state.lastQueueFetchedAt,
    })),
  );

  const {
    machines,
    metrics,
    isLoading: isMachinesLoading,
    isMutating: isMachineMutating,
    error: machineError,
    loadMachines,
    updateStatus: updateMachineStatus,
    setFilter: setMachineFilter,
    selectedMachine,
    isStatusModalOpen,
    openStatusModal,
    closeStatusModal,
    clearError: clearMachineError,
    lastFetchedAt: lastMachineFetchedAt,
  } = useStaffMachineStore(
    useShallow((state) => ({
      machines: state.machines,
      metrics: state.metrics,
      isLoading: state.isLoading,
      isMutating: state.isMutating,
      error: state.error,
      loadMachines: state.loadMachines,
      updateStatus: state.updateStatus,
      setFilter: state.setFilter,
      selectedMachine: state.selectedMachine,
      isStatusModalOpen: state.isStatusModalOpen,
      openStatusModal: state.openStatusModal,
      closeStatusModal: state.closeStatusModal,
      clearError: state.clearError,
      lastFetchedAt: state.lastFetchedAt,
    })),
  );

  const hasCache = lastQueueFetchedAt !== null && lastMachineFetchedAt !== null;

  const [showIntake, setShowIntake] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showReleaseSheet, setShowReleaseSheet] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [releaseActingId, setReleaseActingId] = useState<number | null>(null);
  const [startActingId, setStartActingId] = useState<number | null>(null);

  const unreadMessageCount = useChatStore((state) => state.unreadCount);
  const loadConversations = useChatStore((state) => state.loadConversations);

  useScreenFocusEffect(
    useCallback(() => {
      loadQueue(15).catch(() => undefined);
      loadMachines().catch(() => undefined);
      loadConversations('staff').catch(() => undefined);
    }, [loadQueue, loadMachines, loadConversations]),
  );

  const safeQueue = useMemo(() => (Array.isArray(queue) ? queue : []), [queue]);

  useMachineAssignmentRefresh(
    safeQueue.some(isWaitingForMachine) &&
      !showIntake &&
      !showStartPicker &&
      !showReleaseSheet &&
      !isStatusModalOpen &&
      !isBookingMutating &&
      !isMachineMutating,
    () =>
      Promise.all([
        loadQueue(undefined, { force: true, preservePages: true }),
        loadMachines({ silent: true, force: true }),
      ]),
  );

  const safeMachines = useMemo(() => (Array.isArray(machines) ? machines : []), [machines]);

  const displayTotal = pagination?.total ?? safeQueue.length;

  const totalKg = useMemo(
    () => safeQueue.reduce((sum, b) => sum + (Number(b.weight_kg) || 0), 0),
    [safeQueue],
  );

  const unassignedBookings = useMemo(
    () => safeQueue.filter((b) => b.status === 'pending' && !b.assigned_staff_id),
    [safeQueue],
  );

  const readyBookings = useMemo(
    () => safeQueue.filter((b) => b.status === 'ready_for_pickup'),
    [safeQueue],
  );

  const turnoverList = useMemo(() => {
    const active = safeQueue.filter((b) => b.status !== 'completed' && b.status !== 'cancelled');

    return [...active]
      .sort((a, b) => {
        const pa = TURNOVER_PRIORITY[a.status] ?? 9;
        const pb = TURNOVER_PRIORITY[b.status] ?? 9;

        if (pa !== pb) return pa - pb;

        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;

        return ta - tb;
      })
      .slice(0, 5);
  }, [safeQueue]);

  const nextUp: Booking | null = useMemo(() => {
    if (unassignedBookings.length) {
      return [...unassignedBookings].sort((a, b) => {
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;

        return ta - tb;
      })[0];
    }

    return turnoverList[0] ?? null;
  }, [unassignedBookings, turnoverList]);

  const startableMachines = useMemo(
    () => safeMachines.filter((m) => m.status === 'available' || m.status === 'reserved'),
    [safeMachines],
  );

  const startQueue = useMemo(() => {
    return safeQueue
      .filter((b) => {
        if (b.status === 'assigned') return true;

        if (
          (b.status === 'washing' || b.status === 'in_progress') &&
          (b.service_type === 'wash_and_dry' || b.service_type === 'wash_and_dry_and_fold')
        ) {
          return true;
        }

        return false;
      })
      .sort((a, b) => {
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;

        return ta - tb;
      });
  }, [safeQueue]);

  const releaseQueue = useMemo(() => {
    return safeQueue
      .filter((b) => ['folding', 'ready_for_pickup'].includes(b.status))
      .sort((a, b) => {
        const isAProcessing = a.status !== 'ready_for_pickup';
        const isBProcessing = b.status !== 'ready_for_pickup';

        if (isAProcessing !== isBProcessing) return isAProcessing ? -1 : 1;

        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;

        return ta - tb;
      });
  }, [safeQueue]);

  const completedMachines = useMemo(
    () => safeMachines.filter((m) => m.status === 'completed'),
    [safeMachines],
  );

  const attentionCount = unassignedBookings.length + readyBookings.length + metrics.completed;

  const bayCapsules = useMemo(
    () => [
      {
        id: 'available' as const,
        label: t('Available'),
        count: String(metrics.available),
        sub: t('Ready units'),
        icon: 'check-circle' as const,
        color: '#10B981',
        bgColor: '#D1FAE5',
      },
      {
        id: 'running' as const,
        label: t('In Cycle'),
        count: String(metrics.running),
        sub: t('Running'),
        icon: 'play' as const,
        color: '#0284C7',
        bgColor: '#E0F2FE',
      },
      {
        id: 'completed' as const,
        label: t('Ready'),
        count: String(metrics.completed),
        sub: t('To unload'),
        icon: 'package' as const,
        color: '#D97706',
        bgColor: '#FEF3C7',
      },
    ],
    [metrics, t],
  );

  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const isRefreshing = isManualRefreshing;

  const onRefresh = useCallback(async () => {
    setIsManualRefreshing(true);

    try {
      await Promise.all([
        loadQueue(15, { force: true }).catch(() => undefined),
        loadMachines({ force: true }).catch(() => undefined),
        loadConversations('staff', { force: true }).catch(() => undefined),
      ]);
    } finally {
      setIsManualRefreshing(false);
    }
  }, [loadQueue, loadMachines, loadConversations]);

  const staffName = user?.name || 'Sandra Alex';
  const firstName = staffName.split(' ')[0];
  const initials = getInitials(staffName);
  const greeting = getGreeting();

  const goToMessages = useCallback(() => {
    router.push('/(staff)/messages' as any);
  }, [router]);

  const goToBookingDetail = useCallback(
    (id: number) => {
      router.push({ pathname: '/(staff)/booking/[id]', params: { id: String(id) } });
    },
    [router],
  );

  const goToBookings = useCallback(() => {
    router.push('/(staff)/(tabs)/bookings');
  }, [router]);

  const goToProfile = useCallback(() => {
    router.push('/(staff)/(tabs)/profile');
  }, [router]);

  const goToMachines = useCallback(
    (filter?: 'available' | 'running' | 'completed' | 'all') => {
      if (filter) {
        setMachineFilter(filter);
      }

      router.push('/(staff)/(tabs)/machines');
    },
    [router, setMachineFilter],
  );

  const handleBellPress = useCallback(() => {
    setShowNotifications(true);
  }, []);

  const handleNotificationOpenBooking = useCallback(
    (id: number) => {
      setShowNotifications(false);
      // Small delay so the sheet dismiss animation finishes before navigating.
      setTimeout(() => goToBookingDetail(id), 150);
    },
    [goToBookingDetail],
  );

  const handleNotificationOpenMachines = useCallback(() => {
    setShowNotifications(false);
    setTimeout(() => goToMachines('completed'), 150);
  }, [goToMachines]);

  const handleMachineStatusSubmit = useCallback(
    async (id: number, payload: UpdateMachineStatusPayload) => {
      try {
        await updateMachineStatus(id, payload);
        toast.success(t('Machine updated'), {
          description: t('Bay status set to {value1}.', {
            value1: payload.status.replace(/_/g, ' '),
          }),
        });
      } catch {
        const description =
          useStaffMachineStore.getState().error || t('Could not update bay status.');

        closeStatusModal();
        clearMachineError();

        toast.error(t('Machine update failed'), {
          description,
        });
      }
    },
    [updateMachineStatus, closeStatusModal, clearMachineError, t],
  );

  const handleReleaseBooking = useCallback(
    async (booking: Booking) => {
      const transition = getNextBookingTransition(booking);

      if (transition?.requiresDryerSelection) {
        goToBookingDetail(booking.id);

        return;
      }

      const target: BookingStatus | undefined =
        transition?.nextStatus ??
        (booking.status === 'ready_for_pickup' ? 'completed' : nextStatus[booking.status]);

      if (!target) return;

      setReleaseActingId(booking.id);

      try {
        await updateBookingStatus(booking.id, { status: target });

        const successTitle =
          target === 'ready_for_pickup'
            ? t('Marked ready for pickup')
            : target === 'completed'
              ? t('Handover completed')
              : t('Status advanced');

        toast.success(successTitle, {
          description: t('{value1} • {value2} moved to {value3}.', {
            value1: booking.booking_code,
            value2: booking.customer_name,
            value3: target.replace(/_/g, ' '),
          }),
        });
      } catch {
        toast.error(t('Release failed'), {
          description:
            useStaffBookingStore.getState().error || t('Could not update this booking right now.'),
        });
      } finally {
        setReleaseActingId(null);
      }
    },
    [updateBookingStatus, goToBookingDetail, t],
  );

  const handleStartBooking = useCallback(
    async (booking: Booking) => {
      const transition = getNextBookingTransition(booking);

      if (!transition || getMachineStartBlockReason(booking, transition.nextStatus)) return;

      if (transition.requiresDryerSelection) {
        setShowStartPicker(false);
        setTimeout(() => goToBookingDetail(booking.id), 150);

        return;
      }

      const targetMachineId =
        transition.nextStatus === 'washing'
          ? (booking.assigned_washer_id ?? booking.assigned_machine_id ?? undefined)
          : transition.nextStatus === 'drying'
            ? (booking.assigned_dryer_id ?? undefined)
            : undefined;

      setStartActingId(booking.id);

      try {
        await updateBookingStatus(booking.id, {
          status: transition.nextStatus,
          machine_id: targetMachineId,
        });
        toast.success(
          transition.nextStatus === 'washing'
            ? t('Washer cycle started')
            : t('Dryer cycle started'),
          {
            description: t('{value1} • {value2} is now {value3}.', {
              value1: booking.booking_code,
              value2: booking.customer_name,
              value3: transition.nextStatus === 'washing' ? t('Washing') : t('Drying'),
            }),
          },
        );
      } catch {
        toast.error(t('Cycle start failed'), {
          description:
            useStaffBookingStore.getState().error || t('Could not start machine cycle right now.'),
        });
      } finally {
        setStartActingId(null);
      }
    },
    [updateBookingStatus, goToBookingDetail, t],
  );

  const handlePickStartMachine = useCallback(
    (machine: MachineItem) => {
      setShowStartPicker(false);
      // Small delay so the picker dismiss animation finishes before the status modal opens.
      setTimeout(() => openStatusModal(machine), 150);
    },
    [openStatusModal],
  );

  const handleIntakeClose = useCallback(() => {
    setShowIntake(false);
    loadMachines({ silent: true }).catch(() => undefined);
  }, [loadMachines]);

  const heroSubtitle =
    isRefreshing && !safeQueue.length
      ? t('Loading today’s queue…')
      : t('{value1} booking{value2} • {value3} KG in queue', {
          value1: displayTotal,
          value2: displayTotal === 1 ? '' : 's',
          value3: totalKg.toFixed(1),
        });

  const washersRunning = useMemo(
    () =>
      metrics.washers_running ??
      safeMachines.filter(
        (m) => (m.type === 'washer' || m.code.startsWith('W')) && m.status === 'running',
      ).length,
    [metrics, safeMachines],
  );

  const dryersRunning = useMemo(
    () =>
      metrics.dryers_running ??
      safeMachines.filter(
        (m) => (m.type === 'dryer' || m.code.startsWith('D')) && m.status === 'running',
      ).length,
    [metrics, safeMachines],
  );

  const nextUpConfig = nextUp ? STATUS_CONFIG[nextUp.status] : null;

  const nextUpBay = useMemo(() => {
    if (!nextUp) return t('Unassigned bay');

    if (nextUp.assigned_washer && nextUp.assigned_dryer) {
      return `${nextUp.assigned_washer.code} & ${nextUp.assigned_dryer.code}`;
    }

    if (nextUp.assigned_washer) {
      return nextUp.assigned_washer.code;
    }

    if (nextUp.assigned_dryer) {
      return nextUp.assigned_dryer.code;
    }

    return nextUp.assigned_machine?.code ?? t('Unassigned bay');
  }, [nextUp, t]);

  const nextUpWhen = formatPickupDate(
    nextUp?.estimated_pickup_at ?? nextUp?.created_at,
    t('Today'),
  );

  return {
    // identity
    firstName,
    initials,
    greeting,
    // queue summaries
    heroSubtitle,
    turnoverList,
    nextUp,
    nextUpLabel:
      nextUp?.intake_status === 'awaiting_intake'
        ? t('Receive laundry')
        : (nextUpConfig?.label ?? t('Next ticket')),
    nextUpBay,
    nextUpWhen,
    startQueue,
    startActingId,
    releaseQueue,
    unassignedBookings,
    readyBookings,
    completedMachines,
    unassignedCount: unassignedBookings.length,
    attentionCount,
    // machines
    metrics,
    washersRunning,
    dryersRunning,
    bayCapsules,
    safeMachines,
    startableMachines,
    selectedMachine,
    isStatusModalOpen,
    // loading / errors
    isRefreshing,
    isBookingsLoading,
    isMachinesLoading,
    isBookingMutating,
    isMachineMutating,
    bookingError,
    machineError,
    clearBookingError,
    clearMachineError,
    onRefresh,
    hasCache,
    isInitialLoading:
      (lastQueueFetchedAt === null && !bookingError) ||
      (lastMachineFetchedAt === null && !machineError),
    isLoading: isBookingsLoading || isMachinesLoading,
    // sheets
    showIntake,
    setShowIntake,
    showStartPicker,
    setShowStartPicker,
    showReleaseSheet,
    setShowReleaseSheet,
    showNotifications,
    setShowNotifications,
    releaseActingId,
    closeStatusModal,
    // actions
    goToBookingDetail,
    goToBookings,
    goToMachines,
    goToProfile,
    goToMessages,
    unreadMessageCount,
    handleBellPress,
    handleNotificationOpenBooking,
    handleNotificationOpenMachines,
    handleMachineStatusSubmit,
    handleStartBooking,
    handleReleaseBooking,
    handlePickStartMachine,
    handleIntakeClose,
  };
}

export type StaffHomeData = ReturnType<typeof useStaffHomeData>;
export const useHomeData = useStaffHomeData;
export type HomeData = StaffHomeData;
