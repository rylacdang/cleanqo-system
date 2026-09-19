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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

import { shadows } from '@/constants/shadows';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';

/**
 * Status filter options for the order history list.
 */
type HistoryFilter = 'all' | 'completed' | 'cancelled';

const HISTORY_FILTER_TABS: {
  value: HistoryFilter;
  label: string;
  icon: keyof typeof Feather.glyphMap;
}[] = [
  { value: 'all', label: 'All', icon: 'layers' },
  { value: 'completed', label: 'Completed', icon: 'check-circle' },
  { value: 'cancelled', label: 'Cancelled', icon: 'x-circle' },
];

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

  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [query, setQuery] = useState('');

  const historyCounts = useMemo(
    () => ({
      all: historyBookings.length,
      completed: historyBookings.filter((b) => b.status === 'completed').length,
      cancelled: historyBookings.filter((b) => b.status === 'cancelled').length,
    }),
    [historyBookings],
  );

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();

    return historyBookings.filter((booking) => {
      if (historyFilter !== 'all' && booking.status !== historyFilter) {
        return false;
      }

      if (q) {
        const matchCode = (booking.booking_code || '').toLowerCase().includes(q);
        const matchService = (booking.service_type_label || '').toLowerCase().includes(q);
        const matchStatus = (booking.status_label || '').toLowerCase().includes(q);

        return matchCode || matchService || matchStatus;
      }

      return true;
    });
  }, [historyBookings, historyFilter, query]);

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
            Laundry History
          </Text>

          {/* Search Bar */}
          <View className="mt-3 flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5">
            <Feather name="search" size={16} color="#94A3B8" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search code, service, status..."
              placeholderTextColor="#94A3B8"
              className="ml-2.5 flex-1 text-xs font-semibold text-slate-800"
              clearButtonMode="while-editing"
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.7}>
                <Feather name="x" size={16} color="#94A3B8" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Status Filter Pills */}
        <View className="mt-3">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
          >
            {HISTORY_FILTER_TABS.map(({ value, label, icon }) => {
              const isActive = historyFilter === value;
              const count = historyCounts[value];

              return (
                <TouchableOpacity
                  key={value}
                  onPress={() => setHistoryFilter(value)}
                  activeOpacity={0.8}
                  className={`flex-row items-center rounded-full border px-3.5 py-2 ${
                    isActive ? 'border-slate-900 bg-slate-900' : 'border-slate-200 bg-white'
                  }`}
                >
                  <Feather
                    name={icon}
                    size={12}
                    color={
                      isActive
                        ? '#FFFFFF'
                        : value === 'completed'
                          ? '#059669'
                          : value === 'cancelled'
                            ? '#E11D48'
                            : '#64748B'
                    }
                  />
                  <Text
                    className={`ml-1.5 text-xs font-extrabold ${
                      isActive ? 'text-white' : 'text-slate-600'
                    }`}
                  >
                    {label}
                  </Text>
                  <View
                    className={`ml-1.5 rounded-full px-1.5 py-0.2 ${
                      isActive ? 'bg-white/20' : 'bg-slate-100'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-black ${
                        isActive ? 'text-white' : 'text-slate-500'
                      }`}
                    >
                      {count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* List of past bookings */}
        <View className="px-5 pt-4">
          <View className="mb-3 flex-row items-end justify-between">
            <Text className="text-lg font-black text-slate-900">
              {historyFilter === 'all'
                ? 'Past Orders'
                : historyFilter === 'completed'
                  ? 'Completed Orders'
                  : 'Cancelled Orders'}
            </Text>
            <Text className="text-xs font-black text-primary">{filteredHistory.length} orders</Text>
          </View>

          {filteredHistory.length > 0 ? (
            filteredHistory.map((booking) => {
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
                <Feather name={query ? 'search' : 'clock'} size={30} color="#01B5E5" />
              </View>
              <Text className="mt-4 text-lg font-black text-slate-900">
                {query ? 'No matching orders' : 'No past orders yet'}
              </Text>
              <Text className="mt-1.5 text-center text-sm font-medium text-slate-400 max-w-[260px]">
                {query
                  ? `No orders match "${query}". Try searching with another keyword.`
                  : 'Once your laundry is washed and completed, your orders and receipts will show here.'}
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
