import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { toast } from '@/components/ui/sonner';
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
  nextStatus,
  QueueFilter,
  isWaitingForMachine,
  useMachineAssignmentRefresh,
} from '@/features/shared/booking';

export default function StaffBookingsScreen() {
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
  } = useStaffBookingStore();

  const [filter, setFilter] = useState<QueueFilter>('all');
  const [search, setSearch] = useState('');
  const [showIntake, setShowIntake] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  useFocusEffect(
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

    return safeQueue.filter((booking) => {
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
        const matchService = (booking.service_type_label || '').toLowerCase().includes(q);
        const matchMachine =
          (booking.assigned_machine?.code || '').toLowerCase().includes(q) ||
          (booking.assigned_machine?.name || '').toLowerCase().includes(q);
        const matchPhone = (booking.customer_phone || '').toLowerCase().includes(q);
        const matchStatus = (booking.status_label || '').toLowerCase().includes(q);

        return (
          matchCode || matchCustomer || matchService || matchMachine || matchPhone || matchStatus
        );
      }

      return true;
    });
  }, [filter, safeQueue, search]);

  const handleError = async (operation: () => Promise<unknown>, successMessage?: string) => {
    try {
      await operation();
      if (successMessage) {
        toast.success('Booking updated', { description: successMessage });
      }
    } catch {
      toast.error('Booking update failed', {
        description:
          useStaffBookingStore.getState().error || 'The booking operation could not be completed.',
      });
    }
  };

  const advanceBooking = (booking: Booking) => {
    const transition = getNextBookingTransition(booking);
    if (transition?.requiresDryerSelection) {
      router.push({ pathname: '/(staff)/booking/[id]', params: { id: String(booking.id) } });
      return;
    }
    const status = transition?.nextStatus ?? nextStatus[booking.status];
    if (status) {
      handleError(
        () => updateStatus(booking.id, { status }),
        `Moved to ${status.replace(/_/g, ' ')}.`,
      );
    }
  };

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await loadQueue(undefined, { force: true });
    } finally {
      setIsManualRefreshing(false);
    }
  };

  return (
    <View className="flex-1 bg-[#F4F6F9]" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        scrollEventThrottle={200}
        onScroll={({ nativeEvent }) => {
          const distanceFromBottom =
            nativeEvent.contentSize.height -
            (nativeEvent.layoutMeasurement.height + nativeEvent.contentOffset.y);

          if (distanceFromBottom < 300 && hasMore && !isLoading && !isLoadingMore) {
            loadMoreQueue().catch(() => undefined);
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={handleRefresh}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        {/* Top Header */}
        <View className="px-5 pb-2 pt-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-[28px] font-black tracking-tight text-slate-900">Bookings</Text>

            <TouchableOpacity
              accessibilityLabel="New walk-in intake"
              onPress={() => setShowIntake(true)}
              activeOpacity={0.8}
              className="h-11 w-11 items-center justify-center rounded-2xl bg-[#01B5E5]"
            >
              <Feather name="plus" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View className="mt-3 flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5">
            <Feather name="search" size={16} color="#94A3B8" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search code, customer, service..."
              placeholderTextColor="#94A3B8"
              className="ml-2.5 flex-1 text-xs font-semibold text-slate-800"
              clearButtonMode="while-editing"
            />
            {search ? (
              <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.7}>
                <Feather name="x" size={16} color="#94A3B8" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View className="mx-5 mt-3 flex-row gap-2.5">
          <BookingMetricCard label="Active" value={activeCount} icon="layers" color="#01B5E5" />
          <BookingMetricCard
            label="Unassigned"
            value={unassignedCount}
            icon="inbox"
            color="#F59E0B"
          />
          <BookingMetricCard label="Assigned" value={mineCount} icon="user-check" color="#10B981" />
        </View>

        <BookingFilterTabs filter={filter} onSelectFilter={setFilter} counts={filterCounts} />

        <View className="px-5 pt-5">
          <View className="mb-3 flex-row items-end justify-between">
            <View>
              <Text className="text-lg font-black text-slate-900">Today’s work</Text>
              <Text className="mt-0.5 text-xs font-semibold text-slate-400">
                Laundry bookings to process today
              </Text>
            </View>
            <Text className="text-xs font-black text-primary">{filteredQueue.length} shown</Text>
          </View>

          {error ? (
            <TouchableOpacity
              onPress={clearError}
              className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"
            >
              <Text className="text-sm font-bold text-rose-700">{error}</Text>
              <Text className="mt-1 text-xs font-semibold text-rose-500">Tap to dismiss</Text>
            </TouchableOpacity>
          ) : null}

          {!hasCache ? (
            <View className="items-center justify-center py-20">
              <ActivityIndicator size="large" color="#01B5E5" />
            </View>
          ) : filteredQueue.length ? (
            filteredQueue.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onPress={(item) =>
                  router.push({
                    pathname: '/(staff)/booking/[id]',
                    params: { id: String(item.id) },
                  })
                }
                onClaim={(item) =>
                  handleError(() => claimBooking(item.id), 'Booking claimed and assigned to you.')
                }
                onAdvance={advanceBooking}
                busy={isMutating}
              />
            ))
          ) : (
            <View className="items-center rounded-[24px] border border-dashed border-slate-200 bg-white px-6 py-12">
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <Feather name={search ? 'search' : 'inbox'} size={25} color="#01B5E5" />
              </View>
              <Text
                className="mt-4 text-base font-black text-slate-900"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {search ? 'No matching bookings' : 'This is clear'}
              </Text>
              <Text className="mt-1 text-center text-sm font-medium text-slate-400">
                {search
                  ? `No bookings match "${search}". Try another keyword.`
                  : 'New drop-offs will appear here when they are ready.'}
              </Text>
            </View>
          )}

          {isLoadingMore ? (
            <View className="items-center py-5">
              <ActivityIndicator size="small" color="#01B5E5" />
              <Text className="mt-2 text-xs font-semibold text-slate-400">
                Loading more bookings…
              </Text>
            </View>
          ) : hasMore && filteredQueue.length ? (
            <View className="h-3" />
          ) : null}
        </View>
      </ScrollView>

      <WalkInIntakeModal visible={showIntake} onClose={() => setShowIntake(false)} />
    </View>
  );
}
