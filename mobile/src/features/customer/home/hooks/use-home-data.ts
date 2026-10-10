import { t, useTranslation } from '@/localization';
import { useCallback, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useRouter } from 'expo-router';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import { useAuthStore } from '@/store/use-auth-store';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { useChatStore } from '@/store/use-chat-store';
import { Booking, BookingServiceType } from '@/types/booking';
import { isWaitingForMachine, useMachineAssignmentRefresh } from '@/features/shared/booking';

function getInitials(name?: string | null): string {
  if (!name) return 'JE';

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

const IN_PROGRESS_STATUSES: Booking['status'][] = [
  'pending',
  'assigned',
  'in_progress',
  'washing',
  'drying',
  'folding',
];

/**
 * All live data, derived summaries, and navigation handlers for the customer home screen.
 */
export function useCustomerHomeData() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const unreadMessageCount = useChatStore((state) => state.unreadCount);
  const loadConversations = useChatStore((state) => state.loadConversations);
  const { bookings, activeBooking, loadBookings, isLoading, error, lastFetchedAt } =
    useCustomerBookingStore(
      useShallow((state) => ({
        bookings: state.bookings,
        activeBooking: state.activeBooking,
        loadBookings: state.loadBookings,
        isLoading: state.isLoading,
        error: state.error,
        lastFetchedAt: state.lastFetchedAt,
      })),
    );

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedServiceType, setSelectedServiceType] =
    useState<BookingServiceType>('wash_and_dry_and_fold');
  const [showNotifications, setShowNotifications] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);

    try {
      await Promise.all([
        loadBookings(undefined, undefined, { force: true, preservePages: true }),
        loadConversations('customer', { force: true }),
      ]);
    } catch {
      // The booking store exposes the error for the screen's retry prompt.
    } finally {
      setIsRefreshing(false);
    }
  }, [loadBookings, loadConversations]);

  useScreenFocusEffect(
    useCallback(() => {
      loadBookings().catch(() => undefined);
      loadConversations('customer').catch(() => undefined);
    }, [loadBookings, loadConversations]),
  );

  const hasCache = Boolean(lastFetchedAt['all'] !== undefined);

  const customerName = user?.name || 'Jeno';
  const firstName = customerName.split(' ')[0];
  const initials = getInitials(customerName);
  const greeting = getGreeting();

  const safeBookings = useMemo(() => (Array.isArray(bookings) ? bookings : []), [bookings]);

  useMachineAssignmentRefresh(safeBookings.some(isWaitingForMachine) && !isBookingModalOpen, () =>
    loadBookings(undefined, undefined, { force: true, preservePages: true }),
  );

  const inProgressBookings = useMemo(
    () => safeBookings.filter((b) => IN_PROGRESS_STATUSES.includes(b.status)),
    [safeBookings],
  );

  const readyBookings = useMemo(
    () => safeBookings.filter((b) => b.status === 'ready_for_pickup'),
    [safeBookings],
  );

  const recentDoneBookings = useMemo(() => {
    const toTime = (b: Booking) =>
      b.completed_at
        ? new Date(b.completed_at).getTime()
        : b.created_at
          ? new Date(b.created_at).getTime()
          : 0;

    return safeBookings
      .filter((b) => b.status === 'completed')
      .sort((a, b) => toTime(b) - toTime(a))
      .slice(0, 3);
  }, [safeBookings]);

  const attentionCount = inProgressBookings.length + readyBookings.length;

  const goToLaundry = useCallback(() => {
    router.push('/(customer)/(tabs)/laundry');
  }, [router]);

  const handleStatusCardPress = useCallback(() => {
    if (activeBooking) {
      router.push({
        pathname: '/(customer)/laundry/[id]',
        params: { id: String(activeBooking.id) },
      });
    } else {
      router.push('/(customer)/(tabs)/laundry');
    }
  }, [activeBooking, router]);

  const goToHistory = useCallback(() => {
    router.push('/(customer)/(tabs)/history');
  }, [router]);

  const goToProfile = useCallback(() => {
    router.push('/(customer)/(tabs)/profile');
  }, [router]);

  const goToBubbles = useCallback(() => {
    router.push('/(customer)/bubbles');
  }, [router]);

  const goToMessages = useCallback(() => {
    router.push('/(customer)/messages');
  }, [router]);

  const handleBellPress = useCallback(() => {
    setShowNotifications(true);
  }, []);

  const handleNotificationOpenLaundry = useCallback(() => {
    setShowNotifications(false);
    // Small delay so the sheet dismiss animation finishes before navigating.
    setTimeout(() => goToLaundry(), 150);
  }, [goToLaundry]);

  const handleNotificationOpenHistory = useCallback(() => {
    setShowNotifications(false);
    setTimeout(() => goToHistory(), 150);
  }, [goToHistory]);

  const handleBookingPress = useCallback((serviceType?: BookingServiceType) => {
    setSelectedServiceType(serviceType ?? 'wash_and_dry_and_fold');
    setIsBookingModalOpen(true);
  }, []);

  const handleBookingClose = useCallback(() => {
    setIsBookingModalOpen(false);
  }, []);

  const handleBookingSuccess = useCallback(() => {
    goToLaundry();
  }, [goToLaundry]);

  const services = useMemo(
    () => [
      {
        id: 'wash',
        label: t('Wash'),
        price: '₱80 / load',
        icon: 'droplet' as const,
        color: '#0284A8',
        backgroundColor: '#E0F7FC',
        onPress: () => handleBookingPress('wash'),
      },
      {
        id: 'dry',
        label: t('Dry'),
        price: '₱80 / load',
        icon: 'wind' as const,
        color: '#B45309',
        backgroundColor: '#FFF4D6',
        onPress: () => handleBookingPress('dry'),
      },
      {
        id: 'wash-dry',
        label: t('Wash & Dry'),
        price: '₱160 / load',
        icon: 'refresh-cw' as const,
        color: '#0F766E',
        backgroundColor: '#DDF8EE',
        onPress: () => handleBookingPress('wash_and_dry'),
      },
      {
        id: 'wash-dry-fold',
        label: t('Wash, Dry & Fold'),
        price: '₱275 / load',
        icon: 'layers' as const,
        color: '#6D28D9',
        backgroundColor: '#F1ECFF',
        onPress: () => handleBookingPress('wash_and_dry_and_fold'),
      },
    ],
    [handleBookingPress, t],
  );

  const quickLinks = useMemo(
    () => [
      {
        id: 'laundry',
        title: t('My laundry'),
        description: t('Track an active order'),
        icon: 'inbox' as const,
        backgroundColor: '#E0F7FC',
        iconColor: '#0284A8',
        onPress: () => goToLaundry(),
      },
      {
        id: 'history',
        title: t('Order history'),
        description: t('See your past visits'),
        icon: 'clock' as const,
        backgroundColor: '#F1ECFF',
        iconColor: '#7352C7',
        onPress: () => goToHistory(),
      },
    ],
    [goToLaundry, goToHistory, t],
  );

  return {
    firstName,
    initials,
    greeting,
    activeBooking,
    services,
    quickLinks,
    inProgressBookings,
    readyBookings,
    recentDoneBookings,
    attentionCount,
    unreadMessageCount,
    hasCache,
    isInitialLoading: !hasCache && bookings.length === 0 && !error,
    error,
    isRefreshing,
    onRefresh,
    isLoading,
    isBookingModalOpen,
    selectedServiceType,
    showNotifications,
    setShowNotifications,
    goToLaundry,
    goToProfile,
    goToBubbles,
    goToMessages,
    handleStatusCardPress,
    handleBellPress,
    handleNotificationOpenLaundry,
    handleNotificationOpenHistory,
    handleBookingPress,
    handleBookingClose,
    handleBookingSuccess,
  };
}

export type CustomerHomeData = ReturnType<typeof useCustomerHomeData>;
