import { themeKeyboardAppearance, themeStyle, themeBarStyle, themeColor, useTheme } from '@/theme';
import { OperationStatusBadge } from '@/features/shared/home/components/operation-status-badge';
import {
  formatBookingTotal,
  formatMeasuredLoads,
} from '@/features/shared/booking/utils/intake-display';
import { formatDateOnly } from '@/utils/date';
import { useTranslation, localizeSystemError } from '@/localization';
import { getServiceTypeLabel } from '@/localization/labels';
import { getLocale } from '@/store/use-language-store';
import React, { useCallback, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import Feather from '@expo/vector-icons/Feather';

import { shadows } from '@/constants/shadows';
import { HistorySkeleton, Skeleton } from '@/components/ui/skeleton';
import { CustomerBookingModal } from '@/features/customer/laundry';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { Booking, BookingServiceType } from '@/types/booking';
import { getCustomerBookingStatusLabel } from '@/features/customer/laundry/utils/booking-labels';
import { BookingReviewSheet } from '@/features/shared/review/components/booking-review-sheet';
import { useReviewPrompt } from '@/features/shared/review/hooks/use-review-prompt';

interface MonthGroup {
  key: string;
  label: string;
  bookings: Booking[];
}

const groupDateOf = (booking: Booking): Date | null => {
  const raw = booking.completed_at || booking.dropped_off_at || booking.created_at;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export default function OrderHistoryScreen() {
  useTheme();
  const { t, language } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reviewPrompt = useReviewPrompt();
  const {
    bookings,
    isLoading,
    isLoadingMore,
    hasMore,
    loadBookings,
    loadMoreBookings,
    lastFetchedAt,
    error,
  } = useCustomerBookingStore(
    useShallow((state) => ({
      bookings: state.bookings,
      isLoading: state.isLoading,
      isLoadingMore: state.isLoadingMore,
      hasMore: state.hasMore,
      loadBookings: state.loadBookings,
      loadMoreBookings: state.loadMoreBookings,
      lastFetchedAt: state.lastFetchedAt,
      error: state.error,
    })),
  );

  const [query, setQuery] = useState('');
  const [rebookService, setRebookService] = useState<BookingServiceType | null>(null);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  useScreenFocusEffect(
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

  const hasCache = Boolean(lastFetchedAt['history'] !== undefined);
  const isInitialLoading = !hasCache && historyBookings.length === 0 && !error;

  // Lifetime stats across all past orders (independent of search).
  const summary = useMemo(() => {
    const completed = historyBookings.filter((b) => b.status === 'completed');
    return {
      spent: completed.reduce((sum, b) => sum + (b.total_amount || 0), 0),
      washes: completed.length,
      kilos: completed.reduce((sum, b) => sum + (b.weight_kg || 0), 0),
    };
  }, [historyBookings]);

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();

    return historyBookings.filter((booking) => {
      if (q) {
        const matchCode = (booking.booking_code || '').toLowerCase().includes(q);
        const matchService = (
          getServiceTypeLabel(booking.service_type, booking.service_type_label, language) || ''
        )
          .toLowerCase()
          .includes(q);
        const matchStatus = getCustomerBookingStatusLabel(booking).toLowerCase().includes(q);

        return matchCode || matchService || matchStatus;
      }

      return true;
    });
  }, [historyBookings, query, language]);

  // Newest-first month groups for the timeline.
  const monthGroups = useMemo<MonthGroup[]>(() => {
    const buckets = new Map<string, { label: string; time: number; bookings: Booking[] }>();

    filteredHistory.forEach((booking) => {
      const date = groupDateOf(booking);
      const key = date ? `${date.getFullYear()}-${date.getMonth()}` : 'undated';
      const label = date
        ? date.toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' })
        : t('Older records');
      const time = date ? date.getTime() : 0;

      const existing = buckets.get(key);
      if (existing) {
        existing.bookings.push(booking);
      } else {
        buckets.set(key, { label, time, bookings: [booking] });
      }
    });

    return Array.from(buckets.entries())
      .map(([key, value]) => ({ key, label: value.label, bookings: value.bookings }))
      .sort((a, b) => {
        const timeA = buckets.get(a.key)?.time ?? 0;
        const timeB = buckets.get(b.key)?.time ?? 0;
        return timeB - timeA;
      });
  }, [filteredHistory, t]);

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await loadBookings('history', undefined, { force: true });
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
          <View className="min-w-0 flex-row flex-wrap items-center gap-x-2 gap-y-1">
            <Text className="max-w-full shrink text-[28px] font-black tracking-tight text-slate-900 dark:text-slate-100">
              {t('Laundry History')}
            </Text>
            <OperationStatusBadge />
          </View>

          {/* Search Bar */}
          <View className="mt-3 flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
            <Feather name="search" size={16} color={themeColor('#94A3B8')} />
            <TextInput
              keyboardAppearance={themeKeyboardAppearance()}
              value={query}
              onChangeText={setQuery}
              placeholder={t('Search code, service, status...')}
              placeholderTextColor={themeColor('#94A3B8')}
              className="ml-2.5 flex-1 text-xs font-semibold text-slate-800 dark:text-slate-200"
              clearButtonMode="while-editing"
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.7}>
                <Feather name="x" size={16} color={themeColor('#94A3B8')} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Lifetime Summary Strip */}
        {isInitialLoading ? (
          <View className="mx-5 mt-3">
            <Skeleton height={112} rounded={26} />
          </View>
        ) : (
          <View
            className="mx-5 mt-3 rounded-[26px] bg-white border border-slate-100 p-4 flex-row items-center dark:bg-slate-900 dark:border-slate-800"
            style={themeStyle(shadows.card)}
          >
            <View className="flex-1 items-center">
              <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary/10">
                <Feather name="credit-card" size={18} color={themeColor('#01B5E5')} />
              </View>
              <Text className="mt-1.5 text-base font-black text-slate-900 dark:text-slate-100">
                ₱{summary.spent.toFixed(2)}
              </Text>
              <Text
                className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-400"
                numberOfLines={1}
              >
                {t('Total spent')}
              </Text>
            </View>

            <View className="w-px self-stretch bg-slate-100 dark:bg-slate-800" />

            <View className="flex-1 items-center">
              <View className="h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950">
                <Feather name="package" size={18} color={themeColor('#10B981')} />
              </View>
              <Text className="mt-1.5 text-base font-black text-slate-900 dark:text-slate-100">
                {summary.washes}
              </Text>
              <Text className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-400">
                {t('Washes done')}
              </Text>
            </View>

            <View className="w-px self-stretch bg-slate-100 dark:bg-slate-800" />

            <View className="flex-1 items-center">
              <View className="h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950">
                <Feather name="box" size={18} color={themeColor('#F59E0B')} />
              </View>
              <Text className="mt-1.5 text-base font-black text-slate-900 dark:text-slate-100">
                {summary.kilos % 1 === 0 ? summary.kilos : summary.kilos.toFixed(1)} kg
              </Text>
              <Text className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-400">
                {t('Cleaned')}
              </Text>
            </View>
          </View>
        )}

        {/* Timeline */}
        <View className="px-5 pt-5">
          <View className="mb-4 flex-row items-end justify-between">
            <View>
              <Text className="text-lg font-black text-slate-900 dark:text-slate-100">
                {t('Timeline')}
              </Text>
              <Text className="mt-0.5 text-xs font-semibold text-slate-400 dark:text-slate-400">
                {t('Your past wash records')}
              </Text>
            </View>
            <Text className="text-xs font-black text-primary">
              {filteredHistory.length} {t('laundry')}
            </Text>
          </View>

          {error ? (
            <TouchableOpacity
              onPress={() => handleRefresh().catch(() => undefined)}
              accessibilityRole="button"
              className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950"
            >
              <Text className="text-sm font-bold text-rose-700 dark:text-rose-400">
                {localizeSystemError(error)}
              </Text>
              <Text className="mt-1 text-xs font-semibold text-rose-500">{t('Tap to retry')}</Text>
            </TouchableOpacity>
          ) : null}

          {isInitialLoading ? (
            <HistorySkeleton showSummary={false} />
          ) : monthGroups.length > 0 ? (
            monthGroups.map((group, groupIndex) => (
              <View key={group.key} className="mb-6">
                {/* Month marker */}
                <View className="mb-3 flex-row items-center">
                  <View
                    className={`h-3 w-3 rounded-full border-2 border-white  dark:border-slate-800 ${
                      groupIndex === 0 ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    style={themeStyle(shadows.compact)}
                  />
                  <Text className="ml-2 text-sm font-black text-slate-900 dark:text-slate-100">
                    {group.label}{' '}
                    <Text className="text-xs font-bold text-slate-400 dark:text-slate-400">
                      ({group.bookings.length} {t('laundry)')}
                    </Text>
                  </Text>
                </View>

                {/* Rail + slim record cards */}
                <View
                  className="ml-[5px] border-l-2 border-slate-200/70 pl-4 dark:border-slate-700/70"
                  style={{ gap: 12 }}
                >
                  {group.bookings.map((booking) => {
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
                        className="rounded-[22px] bg-white border border-slate-100 p-4 dark:bg-slate-900 dark:border-slate-800"
                        style={themeStyle(shadows.card)}
                      >
                        <View className="flex-row items-start justify-between">
                          <View className="flex-1 pr-2">
                            <View className="flex-row items-center gap-1.5">
                              <View
                                className={`h-2 w-2 rounded-full ${
                                  isCompleted ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              <Text
                                className="text-sm font-black text-slate-900 dark:text-slate-100"
                                numberOfLines={1}
                              >
                                {getServiceTypeLabel(
                                  booking.service_type,
                                  booking.service_type_label,
                                )}
                              </Text>
                            </View>
                            <Text className="mt-1 text-xs font-semibold text-slate-400 dark:text-slate-400">
                              #{booking.booking_code} •{' '}
                              {formatDateOnly(
                                booking.completed_at ||
                                  booking.dropped_off_at ||
                                  booking.created_at,
                                t('Past order'),
                              )}
                            </Text>
                          </View>

                          <View className="items-end">
                            <Text className="text-base font-black text-slate-900 dark:text-slate-100">
                              {formatBookingTotal(booking)}
                            </Text>
                            <Text className="text-[10px] font-extrabold uppercase text-slate-400 dark:text-slate-400">
                              {booking.payment_method?.toUpperCase() || 'CASH'}
                            </Text>
                          </View>
                        </View>

                        <View className="mt-2 flex-row items-center justify-between">
                          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {formatMeasuredLoads(booking)}
                          </Text>
                          <Text
                            className={`text-[11px] font-black ${
                              isCompleted
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-500'
                            }`}
                          >
                            {getCustomerBookingStatusLabel(booking)}
                          </Text>
                        </View>

                        <View className="mt-3 flex-row items-center justify-between border-t border-dashed border-slate-200 pt-3 dark:border-slate-700">
                          <TouchableOpacity
                            onPress={() => {
                              setRebookService(booking.service_type);
                            }}
                            activeOpacity={0.8}
                            className="flex-row items-center rounded-full bg-primary/10 px-3.5 py-2"
                          >
                            <Feather name="rotate-ccw" size={12} color={themeColor('#01B5E5')} />
                            <Text className="ml-1.5 text-xs font-black text-primary">
                              {t('Book again')}
                            </Text>
                          </TouchableOpacity>

                          <View className="flex-row items-center gap-0.5">
                            <Text className="text-[11px] font-bold text-slate-400 dark:text-slate-400">
                              {t('Receipt')}
                            </Text>
                            <Feather name="chevron-right" size={14} color={themeColor('#94A3B8')} />
                          </View>
                        </View>

                        {(booking.can_review || booking.review) && (
                          <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() => reviewPrompt.open(booking)}
                            activeOpacity={0.8}
                            className="mt-3 flex-row items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800"
                          >
                            <View className="min-w-0 flex-1 flex-row items-center gap-2 pr-3">
                              <View className="h-3.5 w-3.5 shrink-0 rounded-full border border-primary bg-primary">
                                <View className="absolute left-0.5 top-0.5 h-1 w-1 rounded-full bg-white/80 dark:bg-slate-900/80" />
                              </View>
                              <Text className="flex-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                                {t(booking.review ? 'Your review' : 'Write a review')}
                              </Text>
                            </View>
                            <Feather
                              name="arrow-up-right"
                              size={15}
                              color={themeColor('#94A3B8')}
                            />
                          </TouchableOpacity>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))
          ) : (
            /* Empty state */
            <View className="items-center rounded-[26px] border border-dashed border-slate-200 bg-white px-6 py-12 dark:border-slate-700 dark:bg-slate-900">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
                <Feather
                  name={query ? 'search' : 'clock'}
                  size={30}
                  color={themeColor('#01B5E5')}
                />
              </View>
              <Text className="mt-4 text-lg font-black text-slate-900 dark:text-slate-100">
                {query ? t('No matching orders') : t('No past orders yet')}
              </Text>
              <Text className="mt-1.5 text-center text-sm font-medium text-slate-400 max-w-[260px] dark:text-slate-400">
                {query
                  ? t('No orders match "{value1}". Try searching with another keyword.', {
                      value1: query,
                    })
                  : t(
                      'Once your laundry is washed and completed, your orders and receipts will show here.',
                    )}
              </Text>
            </View>
          )}

          {isLoadingMore ? (
            <View className="items-center py-4">
              <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
            </View>
          ) : null}
        </View>
      </ScrollView>

      {reviewPrompt.booking && rebookService === null && (
        <BookingReviewSheet
          key={reviewPrompt.booking.id}
          booking={reviewPrompt.booking}
          onClose={reviewPrompt.close}
          onSaved={() => {
            reviewPrompt.close();
            void loadBookings('history', undefined, { force: true }).catch(() => undefined);
          }}
        />
      )}
      {/* Reusable Booking Modal (prefilled with the same service) */}
      <CustomerBookingModal
        visible={rebookService !== null}
        initialServiceType={rebookService ?? undefined}
        onClose={() => setRebookService(null)}
        onSuccess={() => {
          setRebookService(null);
          loadBookings('history', undefined, { force: true }).catch(() => undefined);
        }}
      />
    </View>
  );
}
