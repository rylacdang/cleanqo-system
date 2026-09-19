import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

import { shadows } from '@/constants/shadows';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';

export default function OrderHistoryScreen() {
  const router = useRouter();
  const { bookings, isLoading, isLoadingMore, hasMore, loadBookings, loadMoreBookings } =
    useCustomerBookingStore();

  useFocusEffect(
    useCallback(() => {
      loadBookings('history').catch(() => undefined);
    }, [loadBookings]),
  );

  const historyBookings = useMemo(() => {
    const list = Array.isArray(bookings) ? bookings : [];
    return list.filter(
      (booking) => booking.status === 'completed' || booking.status === 'cancelled',
    );
  }, [bookings]);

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
            loadMoreBookings('history').catch(() => undefined);
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => loadBookings('history').catch(() => undefined)}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        {/* Top Header */}
        <View className="px-5 pb-2 pt-3">
          <Text className="text-[28px] font-black tracking-tight text-slate-900">
            Order History
          </Text>
        </View>

        {/* List of past bookings */}
        <View className="px-5 pt-2">
          {historyBookings.length > 0 ? (
            historyBookings.map((booking) => {
              const isCompleted = booking.status === 'completed';

              return (
                <TouchableOpacity
                  key={booking.id}
                  activeOpacity={0.78}
                  onPress={() =>
                    router.push({
                      pathname: '/(customer)/laundry/receipt/[id]',
                      params: { id: String(booking.id) },
                    })
                  }
                  className="mb-3.5 rounded-[22px] bg-white border border-slate-100 p-4"
                  style={shadows.card}
                >
                  <View className="flex-row items-start justify-between pb-2.5 border-b border-slate-100">
                    <View className="flex-1 pr-2">
                      <View className="flex-row items-center gap-1.5 flex-wrap">
                        <Text className="text-base font-black text-slate-900" numberOfLines={1}>
                          {booking.service_type_label}
                        </Text>
                        <View
                          className={`rounded-full px-2 py-0.5 border ${
                            isCompleted
                              ? 'bg-emerald-50 border-emerald-100'
                              : 'bg-rose-50 border-rose-100'
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-extrabold ${
                              isCompleted ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {booking.status_label}
                          </Text>
                        </View>
                      </View>
                      <Text className="text-xs font-bold text-slate-400 mt-0.5">
                        Ref #{booking.booking_code}
                      </Text>
                    </View>

                    <View className="items-end flex-row items-center gap-1.5">
                      <View className="items-end">
                        <Text className="text-base font-black text-slate-900">
                          ₱{booking.total_amount.toFixed(2)}
                        </Text>
                        <Text className="text-[10px] font-extrabold uppercase text-slate-400">
                          {booking.payment_method?.toUpperCase() || 'CASH'}
                        </Text>
                      </View>
                      <Feather name="chevron-right" size={16} color="#94A3B8" />
                    </View>
                  </View>

                  {/* Summary row */}
                  <View className="pt-2.5 flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <Feather name="calendar" size={12} color="#94A3B8" />
                      <Text className="ml-1 text-xs font-medium text-slate-500">
                        {booking.completed_formatted ||
                          booking.dropped_off_formatted ||
                          booking.created_at_formatted ||
                          'Past order'}
                      </Text>
                    </View>

                    <Text className="text-xs font-bold text-slate-600">
                      {booking.weight_kg} kg • {booking.loads_count} Load
                    </Text>
                  </View>

                  {/* Add-ons list if any */}
                  {booking.items && booking.items.length > 0 ? (
                    <View className="mt-2 pt-2 border-t border-slate-50 flex-row flex-wrap gap-1">
                      {booking.items.map((item) => (
                        <View
                          key={item.id}
                          className="rounded-lg bg-slate-50 px-2 py-0.5 border border-slate-100"
                        >
                          <Text className="text-[10px] font-semibold text-slate-600">
                            {item.supply_name} x{item.quantity}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })
          ) : (
            /* Empty state */
            <View className="items-center rounded-[26px] border border-dashed border-slate-200 bg-white px-6 py-12">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
                <Feather name="clock" size={30} color="#01B5E5" />
              </View>
              <Text className="mt-4 text-lg font-black text-slate-900">No past orders yet</Text>
              <Text className="mt-1.5 text-center text-sm font-medium text-slate-400 max-w-[260px]">
                Once your laundry is washed and completed, your orders and receipts will show here.
              </Text>
            </View>
          )}

          {isLoadingMore ? (
            <View className="items-center py-4">
              <ActivityIndicator size="small" color="#01B5E5" />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
