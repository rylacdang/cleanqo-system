import { themeKeyboardAppearance, themeStyle, themeBarStyle, themeColor, useTheme } from '@/theme';
import { OperationStatusBadge } from '@/features/shared/home/components/operation-status-badge';
import { useOperationGuard } from '@/hooks/use-operation-guard';
import { useTranslation } from '@/localization';
import { getServiceTypeLabel, getServiceModeLabel } from '@/localization/labels';
import React, { useCallback, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';

import { shadows } from '@/constants/shadows';
import { toast } from '@/components/ui/sonner';
import { ListSkeleton } from '@/components/ui/skeleton';
import {
  getSelfServiceTransition,
  isWaitingForMachine,
  useMachineAssignmentRefresh,
} from '@/features/shared/booking';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { Booking } from '@/types/booking';
import { getCustomerBookingStatusLabel } from '@/features/customer/laundry/utils/booking-labels';
import {
  BookingCard,
  BookingFilterTabs,
  CUSTOMER_FILTER_TABS,
  CustomerBookingFilter,
  CustomerBookingModal,
} from '@/features/customer/laundry';

export default function MyLaundryScreen() {
  useTheme();
  const { t, language } = useTranslation();
  const ensureOperationOpen = useOperationGuard();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    bookings,
    isMutating,
    error,
    loadBookings,
    cancelBooking,
    advanceBookingStatus,
    lastFetchedAt,
  } = useCustomerBookingStore(
    useShallow((state) => ({
      bookings: state.bookings,
      isMutating: state.isMutating,
      error: state.error,
      loadBookings: state.loadBookings,
      cancelBooking: state.cancelBooking,
      advanceBookingStatus: state.advanceBookingStatus,
      lastFetchedAt: state.lastFetchedAt,
    })),
  );

  const [filter, setFilter] = useState<Exclude<CustomerBookingFilter, 'completed'>>('all');
  const [search, setSearch] = useState('');
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  useScreenFocusEffect(
    useCallback(() => {
      loadBookings().catch(() => undefined);
    }, [loadBookings]),
  );

  const safeBookings = useMemo(() => (Array.isArray(bookings) ? bookings : []), [bookings]);
  useMachineAssignmentRefresh(
    safeBookings.some(isWaitingForMachine) && !isBookingModalOpen && !isMutating,
    () => loadBookings(undefined, undefined, { force: true, preservePages: true }),
  );
  const hasCache = Boolean(lastFetchedAt['all'] !== undefined);
  const isInitialLoading = !hasCache && safeBookings.length === 0 && !error;

  // Finished orders live in History, never in the active laundry list.
  const activeBookings = useMemo(
    () => safeBookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled'),
    [safeBookings],
  );

  const activeTabs = useMemo(
    () => CUSTOMER_FILTER_TABS.filter((tab) => tab.value !== 'completed'),
    [],
  );

  const filterCounts = useMemo<Partial<Record<CustomerBookingFilter, number>>>(
    () => ({
      all: activeBookings.length,
      in_progress: activeBookings.filter((b) =>
        ['assigned', 'in_progress', 'washing', 'drying', 'folding'].includes(b.status),
      ).length,
      ready: activeBookings.filter((b) => b.status === 'ready_for_pickup').length,
      pending: activeBookings.filter((b) => b.status === 'pending').length,
    }),
    [activeBookings],
  );

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();

    return activeBookings.filter((booking) => {
      // Tab filter
      if (
        filter === 'in_progress' &&
        !['assigned', 'in_progress', 'washing', 'drying', 'folding'].includes(booking.status)
      ) {
        return false;
      }
      if (filter === 'ready' && booking.status !== 'ready_for_pickup') {
        return false;
      }
      if (filter === 'pending' && booking.status !== 'pending') {
        return false;
      }

      // Search query filter
      if (q) {
        const matchCode = (booking.booking_code || '').toLowerCase().includes(q);
        const matchService = (
          getServiceTypeLabel(booking.service_type, booking.service_type_label, language) || ''
        )
          .toLowerCase()
          .includes(q);
        const matchMode = (
          getServiceModeLabel(booking.service_mode, booking.service_mode_label, language) || ''
        )
          .toLowerCase()
          .includes(q);
        const matchMachine =
          (booking.assigned_machine?.code || '').toLowerCase().includes(q) ||
          (booking.assigned_machine?.name || '').toLowerCase().includes(q);
        const matchStatus = getCustomerBookingStatusLabel(booking).toLowerCase().includes(q);

        return matchCode || matchService || matchMode || matchMachine || matchStatus;
      }

      return true;
    });
  }, [filter, activeBookings, search, language]);

  const handleCancel = (booking: Booking) => {
    Alert.alert(
      t('Cancel Booking'),
      t('Are you sure you want to cancel order #{value1}? Any reserved items will be restocked.', {
        value1: booking.booking_code,
      }),
      [
        { text: t('Keep Booking'), style: 'cancel' },
        {
          text: t('Yes, Cancel'),
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelBooking(booking.id);
              toast.success(t('Booking cancelled'), {
                description: t('Order #{value1} has been cancelled.', {
                  value1: booking.booking_code,
                }),
              });
            } catch (err) {
              toast.error(t('Cancellation failed'), {
                description: err instanceof Error ? err.message : t('Could not cancel booking.'),
              });
            }
          },
        },
      ],
    );
  };

  const handleMessage = useCallback(
    (booking: Booking) => {
      if (!booking?.assigned_staff_id) {
        toast.info(t('Staff Not Assigned'), {
          description: t(
            'You will be able to message the staff once your laundry booking has been claimed.',
          ),
        });
        return;
      }

      // Navigate immediately — the chat screen resolves (or creates) the
      // conversation while showing a skeleton, so the tap never waits on network.
      router.push({
        pathname: '/(customer)/chat/[id]',
        params: { id: 'new', peerId: String(booking.assigned_staff_id) },
      });
    },
    [router, t],
  );

  const handleAdvance = async (booking: Booking) => {
    const next = getSelfServiceTransition(booking)?.nextStatus;
    if (!next) return;

    try {
      await advanceBookingStatus(booking.id, next);
      toast.success(t('Status updated'), {
        description: t('Booking #{value1} moved to {value2}.', {
          value1: booking.booking_code,
          value2: getCustomerBookingStatusLabel(booking, next),
        }),
      });
    } catch (err) {
      toast.error(t('Update failed'), {
        description: err instanceof Error ? err.message : t('Could not advance booking status.'),
      });
    }
  };

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await loadBookings(undefined, undefined, { force: true });
    } finally {
      setIsManualRefreshing(false);
    }
  };

  return (
    <View className="flex-1 bg-[#F4F6F9] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={handleRefresh}
            tintColor={themeColor('#01B5E5')}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
          />
        }
      >
        {/* Top Header */}
        <View className="px-5 pb-2 pt-3">
          <View className="flex-row items-center justify-between">
            <View className="min-w-0 flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-1 pr-3">
              <Text className="max-w-full shrink text-[28px] font-black tracking-tight text-slate-900 dark:text-slate-100">
                {t('My Laundry')}
              </Text>
              <OperationStatusBadge />
            </View>

            <TouchableOpacity
              accessibilityLabel={t('New laundry booking')}
              onPress={() => {
                if (ensureOperationOpen()) setIsBookingModalOpen(true);
              }}
              activeOpacity={0.8}
              className="h-11 w-11 items-center justify-center rounded-2xl bg-[#01B5E5]"
            >
              <Feather name="plus" size={22} color={themeColor('#FFFFFF')} />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View className="mt-3 flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
            <Feather name="search" size={16} color={themeColor('#94A3B8')} />
            <TextInput
              keyboardAppearance={themeKeyboardAppearance()}
              value={search}
              onChangeText={setSearch}
              placeholder={t('Search code, service, station...')}
              placeholderTextColor={themeColor('#94A3B8')}
              className="ml-2.5 flex-1 text-xs font-semibold text-slate-800 dark:text-slate-200"
              clearButtonMode="while-editing"
            />
            {search ? (
              <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.7}>
                <Feather name="x" size={16} color={themeColor('#94A3B8')} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Filter Tabs (active orders only, finished orders live in History) */}
        <BookingFilterTabs
          filter={filter}
          onSelectFilter={(value) => {
            if (value !== 'completed') {
              setFilter(value);
            }
          }}
          counts={filterCounts}
          tabs={activeTabs}
        />

        {/* Bookings list */}
        <View className="px-5 pt-4">
          <View className="mb-3 flex-row items-end justify-between">
            <View>
              <Text className="text-lg font-black text-slate-900 dark:text-slate-100">
                {filter === 'all'
                  ? t('All Laundry')
                  : filter === 'in_progress'
                    ? t('In Progress')
                    : filter === 'ready'
                      ? filteredBookings.some((booking) => booking.service_mode === 'self_service')
                        ? t('Laundry Ready')
                        : t('Ready for Pickup')
                      : filteredBookings.some((booking) => booking.service_mode === 'self_service')
                        ? t('Waiting to Start')
                        : t('Pending Drop-offs')}
              </Text>
              <Text className="mt-0.5 text-xs font-semibold text-slate-400 dark:text-slate-400">
                {filter === 'all'
                  ? t('Your active laundry tickets')
                  : t('Orders currently {value1}', { value1: filter.replace(/_/g, ' ') })}
              </Text>
            </View>
            <Text className="text-xs font-black text-primary">
              {filteredBookings.length} {t('orders')}
            </Text>
          </View>

          {isInitialLoading ? (
            <ListSkeleton />
          ) : filteredBookings.length > 0 ? (
            filteredBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onPress={(item) =>
                  router.push({
                    pathname: '/(customer)/laundry/[id]',
                    params: { id: String(item.id) },
                  })
                }
                onAdvance={handleAdvance}
                onCancel={handleCancel}
                onMessage={handleMessage}
                busy={isMutating}
              />
            ))
          ) : (
            /* Empty State */
            <View className="items-center rounded-[26px] border border-dashed border-slate-200 bg-white px-6 py-12 dark:border-slate-700 dark:bg-slate-900">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-[#01B5E5]/10 border border-[#01B5E5]/20">
                <Feather
                  name={search ? 'search' : 'inbox'}
                  size={30}
                  color={themeColor('#01B5E5')}
                />
              </View>
              <Text className="mt-4 text-lg font-black text-slate-900 dark:text-slate-100">
                {search ? t('No matching bookings') : t('No laundry found')}
              </Text>
              <Text className="mt-1.5 text-center text-sm font-medium text-slate-400 max-w-[260px] dark:text-slate-400">
                {search
                  ? t('No bookings match "{value1}". Try searching with another keyword.', {
                      value1: search,
                    })
                  : t(
                      'Drop off your clothes or schedule a wash to track your live laundry progress here. Finished orders move to History.',
                    )}
              </Text>

              {!search && (
                <TouchableOpacity
                  onPress={() => {
                    if (ensureOperationOpen()) setIsBookingModalOpen(true);
                  }}
                  activeOpacity={0.85}
                  className="mt-6 flex-row items-center rounded-2xl bg-[#01B5E5] px-6 py-3.5"
                  style={themeStyle(shadows.compact)}
                >
                  <Feather name="plus-circle" size={18} color={themeColor('#FFFFFF')} />
                  <Text className="ml-2 text-sm font-black text-white">
                    {t('Book Laundry Now')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Reusable Booking Modal */}
      <CustomerBookingModal
        visible={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onSuccess={() => loadBookings(undefined, undefined, { force: true }).catch(() => undefined)}
      />
    </View>
  );
}
