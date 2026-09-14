import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

import { shadows } from '@/constants/shadows';
import { toast } from '@/components/ui/sonner';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { Booking } from '@/types/booking';
import { BookingStageStepper } from '@/features/shared-booking';
import { CustomerBookingModal } from '@/features/customer-booking';

const truncateSupplyName = (name: string, maxLen = 22) => {
  if (!name) return '';
  const trimmed = name.trim();
  return trimmed.length > maxLen ? `${trimmed.slice(0, maxLen).trimEnd()}...` : trimmed;
};

export default function MyLaundryScreen() {
  const { bookings, isLoading, isMutating, error, loadBookings, cancelBooking, clearError } =
    useCustomerBookingStore();

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [expandedSupplies, setExpandedSupplies] = useState<Record<number, boolean>>({});

  const toggleExpandSupplies = useCallback((bookingId: number) => {
    setExpandedSupplies((prev) => ({
      ...prev,
      [bookingId]: !prev[bookingId],
    }));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBookings('active').catch(() => undefined);
    }, [loadBookings]),
  );

  const activeBookings = useMemo(() => {
    const list = Array.isArray(bookings) ? bookings : [];
    return list.filter(
      (booking) => booking.status !== 'completed' && booking.status !== 'cancelled',
    );
  }, [bookings]);

  const handleCancel = (booking: Booking) => {
    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel order #${booking.booking_code}? Any reserved items will be restocked.`,
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelBooking(booking.id);
              toast.success('Booking cancelled', {
                description: `Order #${booking.booking_code} has been cancelled.`,
              });
            } catch (err) {
              toast.error('Cancellation failed', {
                description: err instanceof Error ? err.message : 'Could not cancel booking.',
              });
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => loadBookings('active').catch(() => undefined)}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        {/* Top Header */}
        <View className="px-5 pb-3 pt-4">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-black uppercase tracking-[2px] text-[#01B5E5]">
                Active Cycle Tracker
              </Text>
              <Text className="mt-1 text-[28px] font-black tracking-tight text-slate-900">
                My Laundry
              </Text>
            </View>

            {/* Booking Action Button in Header - Icon only like staff booking */}
            <TouchableOpacity
              onPress={() => setIsBookingModalOpen(true)}
              activeOpacity={0.8}
              className="h-12 w-12 items-center justify-center rounded-2xl bg-[#01B5E5]"
              style={shadows.compact}
            >
              <Feather name="plus" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text className="mt-1 text-sm font-semibold text-slate-500">
            Track your laundry loads, wash cycle timers, and pickup alerts.
          </Text>
        </View>

        {/* Error notice if any */}
        {error ? (
          <TouchableOpacity
            onPress={clearError}
            className="mx-5 mb-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"
          >
            <Text className="text-sm font-bold text-rose-700">{error}</Text>
            <Text className="mt-1 text-xs font-semibold text-rose-500">Tap to dismiss</Text>
          </TouchableOpacity>
        ) : null}

        {/* Active bookings list */}
        <View className="px-5 pt-2">
          {activeBookings.length > 0 ? (
            activeBookings.map((booking) => {
              const hasItems = Array.isArray(booking.items) && booking.items.length > 0;
              const firstItem = hasItems ? booking.items![0] : null;
              const remainingCount = hasItems ? booking.items!.length - 1 : 0;
              const suppliesTotal = hasItems
                ? Number(
                    booking.supplies_total ??
                      booking.items!.reduce((sum, item) => sum + Number(item.subtotal || 0), 0),
                  )
                : 0;
              const isSuppliesExpanded = !!expandedSupplies[booking.id];

              return (
                <View
                  key={booking.id}
                className="mb-4 rounded-[26px] bg-white border border-slate-100 p-4"
                style={shadows.card}
              >
                {/* Booking Card Header */}
                <View className="flex-row items-start justify-between pb-3 border-b border-slate-100">
                  <View className="flex-1 pr-2">
                    <View className="flex-row items-center gap-1.5 flex-wrap">
                      <Text className="text-base font-black text-slate-900" numberOfLines={1}>
                        {booking.service_type_label}
                      </Text>
                      <View className="rounded-full bg-cyan-50 px-2 py-0.5 border border-cyan-100">
                        <Text className="text-[10px] font-extrabold text-cyan-800">
                          {booking.status_label}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-xs font-bold text-slate-400 mt-1">
                      Ref #{booking.booking_code} •{' '}
                      {booking.is_drop_off ? 'Drop-off Service' : 'Self-Service'}
                    </Text>
                  </View>

                  <View className="items-end">
                    <Text className="text-base font-black text-[#01B5E5]">
                      ₱{booking.total_amount.toFixed(2)}
                    </Text>
                    <Text className="text-[11px] font-bold text-slate-400 capitalize">
                      {booking.payment_status}
                    </Text>
                  </View>
                </View>

                {/* Progress Stepper */}
                <BookingStageStepper
                  booking={booking}
                  className="mt-3 w-full rounded-2xl bg-white p-4 border border-slate-100"
                />

                {/* Details specs */}
                <View className="mt-3 rounded-2xl bg-slate-50 p-3 border border-slate-100 gap-2">
                  <View className="flex-row justify-between items-center gap-2">
                    <Text className="text-xs font-bold text-slate-500 shrink-0" numberOfLines={1}>
                      Estimated Weight
                    </Text>
                    <Text
                      className="text-xs font-black text-slate-800 text-right flex-1"
                      numberOfLines={1}
                    >
                      {booking.weight_kg} kg • {booking.loads_count} Load
                    </Text>
                  </View>

                  <View className="flex-row justify-between items-center gap-2">
                    <Text className="text-xs font-bold text-slate-500 shrink-0" numberOfLines={1}>
                      Assigned Station / Bay
                    </Text>
                    <Text
                      className="text-xs font-black text-slate-800 text-right flex-1"
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {booking.assigned_machine
                        ? `Bay ${booking.assigned_machine.code}`
                        : 'Pending bay allocation'}
                    </Text>
                  </View>

                  <View className="flex-row justify-between items-center gap-2">
                    <Text className="text-xs font-bold text-slate-500 shrink-0" numberOfLines={1}>
                      Laundry Specialist
                    </Text>
                    <Text
                      className="text-xs font-black text-slate-800 text-right flex-1"
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {booking.assigned_staff?.name || 'Cleanqo intake queue'}
                    </Text>
                  </View>

                  {booking.estimated_pickup_formatted ? (
                    <View className="flex-row justify-between items-center gap-2">
                      <Text className="text-xs font-bold text-slate-500 shrink-0" numberOfLines={1}>
                        Target Pickup
                      </Text>
                      <Text
                        className="text-xs font-black text-[#01B5E5] text-right flex-1"
                        numberOfLines={1}
                      >
                        {booking.estimated_pickup_formatted}
                      </Text>
                    </View>
                  ) : null}

                  {hasItems && firstItem ? (
                    <View className="pt-2 border-t border-slate-200/60">
                      <Text className="text-[11px] font-bold text-slate-500 mb-1">
                        Add-on Supplies:
                      </Text>

                      <TouchableOpacity
                        activeOpacity={remainingCount > 0 ? 0.7 : 1}
                        onPress={() => {
                          if (remainingCount > 0) {
                            toggleExpandSupplies(booking.id);
                          }
                        }}
                      >
                        <View className="flex-row items-center justify-between py-0.5">
                          <View className="flex-row items-center flex-1 mr-2 min-w-0">
                            <Text
                              className="text-xs text-slate-700 font-medium truncate shrink max-w-[190px]"
                              numberOfLines={1}
                              ellipsizeMode="tail"
                              style={{ flexShrink: 1, maxWidth: 190 }}
                            >
                              • {truncateSupplyName(firstItem.supply_name, 22)} (x{firstItem.quantity})
                            </Text>
                            {remainingCount > 0 && (
                              <View className="ml-1.5 flex-row items-center rounded-full bg-cyan-50 px-1.5 py-0.5 border border-cyan-100 shrink-0">
                                <Text className="text-[10px] font-extrabold text-cyan-800">
                                  +{remainingCount}
                                </Text>
                                <Feather
                                  name={isSuppliesExpanded ? 'chevron-up' : 'chevron-down'}
                                  size={10}
                                  color="#0e7490"
                                  style={{ marginLeft: 2 }}
                                />
                              </View>
                            )}
                          </View>
                          <Text className="text-xs font-bold text-slate-800 shrink-0">
                            ₱
                            {(isSuppliesExpanded
                              ? Number(firstItem.subtotal)
                              : suppliesTotal
                            ).toFixed(2)}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {isSuppliesExpanded &&
                        booking.items!.slice(1).map((item) => (
                          <View
                            key={item.id}
                            className="flex-row items-center justify-between py-0.5"
                          >
                            <Text
                              className="text-xs text-slate-700 font-medium truncate flex-1 mr-2 max-w-[220px]"
                              numberOfLines={1}
                              ellipsizeMode="tail"
                              style={{ flexShrink: 1, maxWidth: 220 }}
                            >
                              • {truncateSupplyName(item.supply_name, 26)} (x{item.quantity})
                            </Text>
                            <Text className="text-xs font-bold text-slate-800 shrink-0">
                              ₱{Number(item.subtotal).toFixed(2)}
                            </Text>
                          </View>
                        ))}
                    </View>
                  ) : null}
                </View>

                {/* Actions: Cancel if still pending */}
                {booking.status === 'pending' ? (
                  <View className="mt-3.5 pt-3 border-t border-slate-100 flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <Feather name="clock" size={13} color="#F59E0B" />
                      <Text className="ml-1.5 text-xs font-bold text-amber-700">
                        Drop off items at counter anytime
                      </Text>
                    </View>

                    <TouchableOpacity
                      disabled={isMutating}
                      onPress={() => handleCancel(booking)}
                      activeOpacity={0.7}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50"
                    >
                      <Text className="text-xs font-extrabold text-rose-700">Cancel</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
                </View>
              );
            })
          ) : (
            /* Empty State with prominent Booking Button */
            <View className="items-center rounded-[26px] border border-dashed border-slate-200 bg-white px-6 py-12">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-[#01B5E5]/10 border border-[#01B5E5]/20">
                <Feather name="inbox" size={30} color="#01B5E5" />
              </View>
              <Text className="mt-4 text-lg font-black text-slate-900">No laundry in progress</Text>
              <Text className="mt-1.5 text-center text-sm font-medium text-slate-400 max-w-[260px]">
                Drop off your clothes or schedule a wash to track your live laundry progress here.
              </Text>

              {/* Prominent Booking CTA in empty state */}
              <TouchableOpacity
                onPress={() => setIsBookingModalOpen(true)}
                activeOpacity={0.85}
                className="mt-6 flex-row items-center rounded-2xl bg-[#01B5E5] px-6 py-3.5"
                style={shadows.compact}
              >
                <Feather name="plus-circle" size={18} color="#FFFFFF" />
                <Text className="ml-2 text-sm font-black text-white">Book Laundry Now</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Reusable Booking Modal */}
      <CustomerBookingModal
        visible={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onSuccess={() => loadBookings('active').catch(() => undefined)}
      />
    </SafeAreaView>
  );
}
