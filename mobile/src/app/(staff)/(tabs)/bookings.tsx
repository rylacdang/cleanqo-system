import { themeKeyboardAppearance, themeBarStyle, themeColor, useTheme } from '@/theme';
import { OperationStatusBadge } from '@/features/shared/home/components/operation-status-badge';
import { useOperationGuard } from '@/hooks/use-operation-guard';
import { useTranslation, localizeSystemError } from '@/localization';
import { getServiceTypeLabel, getBookingStatusLabel } from '@/localization/labels';
import React, { useCallback, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  ActivityIndicator,
  RefreshControl,
  FlatList,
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
import { toast } from '@/components/ui/sonner';
import { ListSkeleton, MetricsSkeleton } from '@/components/ui/skeleton';
import { DeferredScreen } from '@/components/navigation/deferred-screen';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { Booking } from '@/types/booking';
import {
  BookingCard,
  BookingFilterTabs,
  BookingMetricCard,
  WalkInIntakeModal,
} from '@/features/staff/booking';
import {
  getNextBookingTransition,
  getMachineStartBlockReason,
  nextStatus,
  QueueFilter,
  isWaitingForMachine,
  useMachineAssignmentRefresh,
} from '@/features/shared/booking';

export default function StaffBookingsScreen() {
  useTheme();
  const { t } = useTranslation();
  return (
    <DeferredScreen title={t('Bookings')}>
      <StaffBookingsContent />
    </DeferredScreen>
  );
}

function StaffBookingsContent() {
  useTheme();
  const { t, language } = useTranslation();
  const ensureOperationOpen = useOperationGuard();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    queue,
    isLoading,
    isLoadingMore,
    hasMore,
    isMutating,
    error,
    loadQueue,
    loadMoreQueue,
    claimBooking,
    updateStatus,
    clearError,
    lastQueueFetchedAt,
  } = useStaffBookingStore(
    useShallow((state) => ({
      queue: state.queue,
      isLoading: state.isLoading,
      isLoadingMore: state.isLoadingMore,
      hasMore: state.hasMore,
      isMutating: state.isMutating,
      error: state.error,
      loadQueue: state.loadQueue,
      loadMoreQueue: state.loadMoreQueue,
      claimBooking: state.claimBooking,
      updateStatus: state.updateStatus,
      clearError: state.clearError,
      lastQueueFetchedAt: state.lastQueueFetchedAt,
    })),
  );

  const [filter, setFilter] = useState<QueueFilter>('all');
  const [search, setSearch] = useState('');
  const [showIntake, setShowIntake] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  useScreenFocusEffect(
    useCallback(() => {
      loadQueue().catch(() => undefined);
    }, [loadQueue]),
  );

  const safeQueue = useMemo(() => (Array.isArray(queue) ? queue : []), [queue]);
  useMachineAssignmentRefresh(
    safeQueue.some(isWaitingForMachine) && !showIntake && !isMutating,
    () => loadQueue(undefined, { force: true, preservePages: true }),
  );
  const hasCache = lastQueueFetchedAt !== null;
  const isInitialLoading = !hasCache && safeQueue.length === 0 && !error;

  const unassignedCount = useMemo(
    () =>
      safeQueue.filter((booking) => booking.status === 'pending' && !booking.assigned_staff_id)
        .length,
    [safeQueue],
  );

  const activeCount = useMemo(
    () =>
      safeQueue.filter(
        (booking) => booking.status !== 'completed' && booking.status !== 'cancelled',
      ).length,
    [safeQueue],
  );

  const mineCount = useMemo(
    () =>
      safeQueue.filter(
        (booking) =>
          booking.assigned_staff_id !== null &&
          booking.status !== 'completed' &&
          booking.status !== 'cancelled',
      ).length,
    [safeQueue],
  );

  const filterCounts = useMemo<Record<QueueFilter, number>>(
    () => ({
      all: safeQueue.length,
      unassigned: unassignedCount,
      mine: mineCount,
      completed: safeQueue.filter((booking) => booking.status === 'completed').length,
    }),
    [safeQueue, unassignedCount, mineCount],
  );

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();

    return safeQueue
      .filter((booking) => {
        // Tab filter
        if (
          filter === 'unassigned' &&
          !(booking.status === 'pending' && !booking.assigned_staff_id)
        ) {
          return false;
        }
        if (filter === 'mine' && booking.assigned_staff_id === null) {
          return false;
        }
        if (filter === 'completed' && booking.status !== 'completed') {
          return false;
        }

        // Search filter
        if (q) {
          const matchCode = (booking.booking_code || '').toLowerCase().includes(q);
          const matchCustomer = (booking.customer_name || '').toLowerCase().includes(q);
          const matchService = (
            getServiceTypeLabel(booking.service_type, booking.service_type_label, language) || ''
          )
            .toLowerCase()
            .includes(q);
          const matchMachine =
            (booking.assigned_machine?.code || '').toLowerCase().includes(q) ||
            (booking.assigned_machine?.name || '').toLowerCase().includes(q);
          const matchPhone = (booking.customer_phone || '').toLowerCase().includes(q);
          const matchStatus = (
            getBookingStatusLabel(booking.status, booking.status_label, language) || ''
          )
            .toLowerCase()
            .includes(q);

          return (
            matchCode || matchCustomer || matchService || matchMachine || matchPhone || matchStatus
          );
        }

        return true;
      })
      .sort((first, second) => {
        const firstClosed = first.status === 'completed' || first.status === 'cancelled';
        const secondClosed = second.status === 'completed' || second.status === 'cancelled';

        return (
          Number(firstClosed) - Number(secondClosed) ||
          Number(first.service_mode === 'self_service') -
            Number(second.service_mode === 'self_service')
        );
      });
  }, [filter, safeQueue, search, language]);

  const handleError = useCallback(
    async (operation: () => Promise<unknown>, successMessage?: string) => {
      try {
        await operation();
        if (successMessage) {
          toast.success(t('Booking updated'), { description: successMessage });
        }
      } catch {
        toast.error(t('Booking update failed'), {
          description:
            useStaffBookingStore.getState().error ||
            t('The booking operation could not be completed.'),
        });
      }
    },
    [t],
  );

  const openBooking = useCallback(
    (booking: Booking) => {
      router.push({ pathname: '/(staff)/booking/[id]', params: { id: String(booking.id) } });
    },
    [router],
  );

  const handleClaim = useCallback(
    (booking: Booking) => {
      handleError(() => claimBooking(booking.id), t('Booking claimed and assigned to you.'));
    },
    [claimBooking, handleError, t],
  );

  const advanceBooking = useCallback(
    (booking: Booking) => {
      const transition = getNextBookingTransition(booking);
      if (getMachineStartBlockReason(booking, transition?.nextStatus ?? nextStatus[booking.status]))
        return;
      if (transition?.requiresDryerSelection) {
        router.push({ pathname: '/(staff)/booking/[id]', params: { id: String(booking.id) } });
        return;
      }
      const status = transition?.nextStatus ?? nextStatus[booking.status];
      if (status) {
        handleError(
          () => updateStatus(booking.id, { status }),
          t('Moved to {value1}.', { value1: status.replace(/_/g, ' ') }),
        );
      }
    },
    [router, updateStatus, handleError, t],
  );

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await loadQueue(undefined, { force: true });
    } finally {
      setIsManualRefreshing(false);
    }
  };

  return (
    <View className="flex-1 bg-[#F4F6F9] dark:bg-[#020617]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={themeBarStyle('dark-content')} />
      <FlatList
        data={isInitialLoading ? [] : filteredQueue}
        keyExtractor={(booking) => String(booking.id)}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={5}
        extraData={isMutating}
        renderItem={({ item: booking }) => (
          <View className="px-5">
            <BookingCard
              booking={booking}
              onPress={openBooking}
              onClaim={handleClaim}
              onAdvance={advanceBooking}
              busy={isMutating}
            />
          </View>
        )}
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (!isInitialLoading && hasMore && !isLoading && !isLoadingMore) {
            loadMoreQueue().catch(() => undefined);
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={handleRefresh}
            tintColor={themeColor('#01B5E5')}
            colors={['#01B5E5']}
            progressBackgroundColor={themeColor('#FFFFFF', 'background')}
          />
        }
        ListHeaderComponent={
          <>
            {/* Top Header */}
            <View className="px-5 pb-2 pt-3">
              <View className="flex-row items-center justify-between">
                <View className="min-w-0 flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-1 pr-3">
                  <Text className="max-w-full shrink text-[28px] font-black tracking-tight text-slate-900 dark:text-slate-100">
                    {t('Bookings')}
                  </Text>
                  <OperationStatusBadge />
                </View>

                <TouchableOpacity
                  accessibilityLabel={t('New walk-in intake')}
                  onPress={() => {
                    if (ensureOperationOpen()) setShowIntake(true);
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
                  placeholder={t('Search code, customer, service...')}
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

            {isInitialLoading ? (
              <MetricsSkeleton />
            ) : (
              <View className="mx-5 mt-3 flex-row gap-2.5">
                <BookingMetricCard
                  label={t('Active')}
                  value={activeCount}
                  icon="layers"
                  color={themeColor('#01B5E5')}
                />
                <BookingMetricCard
                  label={t('Unassigned')}
                  value={unassignedCount}
                  icon="inbox"
                  color={themeColor('#F59E0B')}
                />
                <BookingMetricCard
                  label={t('Assigned')}
                  value={mineCount}
                  icon="user-check"
                  color={themeColor('#10B981')}
                />
              </View>
            )}

            <BookingFilterTabs filter={filter} onSelectFilter={setFilter} counts={filterCounts} />

            <View className="px-5 pt-5">
              <View className="mb-3 flex-row items-end justify-between">
                <View>
                  <Text className="text-lg font-black text-slate-900 dark:text-slate-100">
                    {t('Today’s work')}
                  </Text>
                  <Text className="mt-0.5 text-xs font-semibold text-slate-400 dark:text-slate-400">
                    {t('Laundry bookings to process today')}
                  </Text>
                </View>
                <Text className="text-xs font-black text-primary">
                  {filteredQueue.length} {t('shown')}
                </Text>
              </View>

              {error ? (
                <TouchableOpacity
                  onPress={hasCache ? clearError : () => handleRefresh().catch(() => undefined)}
                  className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950"
                >
                  <Text className="text-sm font-bold text-rose-700 dark:text-rose-400">
                    {localizeSystemError(error)}
                  </Text>
                  <Text className="mt-1 text-xs font-semibold text-rose-500">
                    {hasCache ? t('Tap to dismiss') : t('Tap to retry')}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        }
        ListEmptyComponent={
          <View className="px-5">
            {isInitialLoading ? (
              <ListSkeleton />
            ) : (
              <View className="items-center rounded-[24px] border border-dashed border-slate-200 bg-white px-6 py-12 dark:border-slate-700 dark:bg-slate-900">
                <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                  <Feather
                    name={search ? 'search' : 'inbox'}
                    size={25}
                    color={themeColor('#01B5E5')}
                  />
                </View>
                <Text
                  className="mt-4 text-base font-black text-slate-900 dark:text-slate-100"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {search ? t('No matching bookings') : t('This is clear')}
                </Text>
                <Text className="mt-1 text-center text-sm font-medium text-slate-400 dark:text-slate-400">
                  {search
                    ? t('No bookings match "{value1}". Try another keyword.', { value1: search })
                    : t('New drop-offs will appear here when they are ready.')}
                </Text>
              </View>
            )}
          </View>
        }
        ListFooterComponent={
          isLoadingMore ? (
            <View className="items-center py-5">
              <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
              <Text className="mt-2 text-xs font-semibold text-slate-400 dark:text-slate-400">
                {t('Loading more bookings…')}
              </Text>
            </View>
          ) : hasMore && filteredQueue.length ? (
            <View className="h-3" />
          ) : null
        }
      />

      <WalkInIntakeModal visible={showIntake} onClose={() => setShowIntake(false)} />
    </View>
  );
}
