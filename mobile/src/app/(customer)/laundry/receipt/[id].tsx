import React, { useCallback, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { Button } from '@/components/ui/button';
import { ReceiptCard } from '@/features/customer/laundry';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { Booking } from '@/types/booking';

/**
 * Standalone keepsake receipt for a completed or cancelled order.
 */
export default function CustomerOrderReceiptScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = Number(id);
  const insets = useSafeAreaInsets();

  const { selectedBooking, bookings, isLoading, loadBooking } = useCustomerBookingStore();

  // Load the receipt booking on mount.
  useEffect(() => {
    if (bookingId && Number.isFinite(bookingId)) {
      loadBooking(bookingId).catch(() => undefined);
    }
  }, [bookingId, loadBooking]);

  // Prefer the freshly loaded booking, fall back to the cached list.
  const booking: Booking | null = useMemo(() => {
    if (selectedBooking && selectedBooking.id === bookingId) {
      return selectedBooking;
    }
    const fromList = bookings.find((b) => b.id === bookingId);
    return fromList || selectedBooking || null;
  }, [selectedBooking, bookings, bookingId]);

  const handleDone = useCallback(() => {
    router.back();
  }, [router]);

  const handleRefresh = useCallback(() => {
    if (bookingId) {
      loadBooking(bookingId).catch(() => undefined);
    }
  }, [bookingId, loadBooking]);

  const handleBookAgain = useCallback(() => {
    router.push('/(customer)/(tabs)/laundry' as any);
  }, [router]);

  if (isLoading && !booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] items-center justify-center">
        <ActivityIndicator size="large" color="#01B5E5" />
        <Text className="mt-3 text-sm font-bold text-slate-500">Loading your receipt...</Text>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] items-center justify-center px-6">
        <View className="h-16 w-16 items-center justify-center rounded-3xl border border-rose-200 bg-rose-50">
          <Feather name="alert-circle" size={32} color="#E11D48" />
        </View>
        <Text className="mt-4 text-xl font-black text-slate-900">Receipt Not Found</Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500">
          This order receipt could not be loaded or is not accessible.
        </Text>
        <Button
          label="Back to History"
          variant="outline"
          size="md"
          className="mt-6"
          onPress={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  return (
    <View className="flex-1 bg-[#F8FAFC]" style={{ flex: 1, paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />

      {/* Top app bar */}
      <View className="flex-row items-center justify-between px-5 pt-2 pb-2">
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center rounded-full bg-white border border-slate-200"
        >
          <Feather name="arrow-left" size={18} color="#0F172A" />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-slate-400">
            Order Receipt
          </Text>
          <Text className="text-base font-black text-slate-900 tracking-tight">
            {booking.booking_code}
          </Text>
        </View>

        <View className="h-10 w-10" />
      </View>

      <ScrollView
        className="flex-1"
        style={{ flex: 1, flexShrink: 1 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 96 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        <ReceiptCard booking={booking} onDone={handleDone} onBookAgain={handleBookAgain} />
      </ScrollView>
    </View>
  );
}
