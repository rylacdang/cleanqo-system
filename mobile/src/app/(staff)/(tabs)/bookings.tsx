import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { toast } from '@/components/ui/sonner';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { Booking } from '@/types/booking';
import {
  BookingCard,
  BookingFilterTabs,
  BookingMetricCard,
  WalkInIntakeModal,
  nextStatus,
  QueueFilter,
} from '@/features/staff-booking';

export default function StaffBookingsScreen() {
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
  } = useStaffBookingStore();

  const [filter, setFilter] = useState<QueueFilter>('all');
  const [showIntake, setShowIntake] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadQueue().catch(() => undefined);
    }, [loadQueue]),
  );

  const safeQueue = useMemo(() => (Array.isArray(queue) ? queue : []), [queue]);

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

  const filteredQueue = useMemo(() => {
    return safeQueue.filter((booking) => {
      if (filter === 'unassigned') {
        return booking.status === 'pending' && !booking.assigned_staff_id;
      }
      if (filter === 'mine') {
        return booking.assigned_staff_id !== null;
      }
      if (filter === 'completed') {
        return booking.status === 'completed';
      }
      return true;
    });
  }, [filter, safeQueue]);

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
    const status = nextStatus[booking.status];
    if (status) {
      handleError(
        () => updateStatus(booking.id, { status }),
        `Moved to ${status.replace(/_/g, ' ')}.`,
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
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
            refreshing={isLoading}
            onRefresh={() => loadQueue().catch(() => undefined)}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        <View className="px-5 pb-3 pt-4">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-black uppercase tracking-[2px] text-primary">
                Operations ledger
              </Text>
              <Text className="mt-1 text-[30px] font-black tracking-tight text-slate-900">
                Bookings
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowIntake(true)}
              activeOpacity={0.8}
              className="h-12 w-12 items-center justify-center rounded-2xl bg-primary"
              style={shadows.compact}
            >
              <Feather name="plus" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text className="mt-1 text-sm font-semibold text-slate-500">
            Keep the intake line moving, one ticket at a time.
          </Text>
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

        <BookingFilterTabs filter={filter} onSelectFilter={setFilter} />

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

          {filteredQueue.length ? (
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
                <Feather name="inbox" size={25} color="#01B5E5" />
              </View>
              <Text
                className="mt-4 text-base font-black text-slate-900"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                This is clear
              </Text>
              <Text className="mt-1 text-center text-sm font-medium text-slate-400">
                New drop-offs will appear here when they are ready.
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
    </SafeAreaView>
  );
}
