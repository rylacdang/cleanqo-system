import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Button } from '@/components/ui/button';
import { BaseModal } from '@/components/ui/modal';
import { DetailSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/sonner';
import { BookingHeroCard, BookingSpecsCard } from '@/features/customer/laundry';
import { BookingStageStepper, STATUS_CONFIG } from '@/features/shared/booking';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { Booking, BookingStatus } from '@/types/booking';

export default function CustomerLaundryDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = Number(id);
  const insets = useSafeAreaInsets();

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusNotes, setStatusNotes] = useState('');

  const {
    selectedBooking,
    bookings,
    isLoading,
    isRefreshing,
    isMutating,
    error,
    loadBooking,
    cancelBooking,
    advanceBookingStatus,
    clearError,
  } = useCustomerBookingStore();

  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // Sync / refresh booking data
  useEffect(() => {
    if (bookingId && Number.isFinite(bookingId)) {
      loadBooking(bookingId).catch(() => undefined);
    }
  }, [bookingId, loadBooking]);

  // Read authoritative booking from store
  const booking: Booking | null = useMemo(() => {
    if (selectedBooking && selectedBooking.id === bookingId) {
      return selectedBooking;
    }
    const fromList = bookings.find((b) => b.id === bookingId);
    return fromList || selectedBooking || null;
  }, [selectedBooking, bookings, bookingId]);

  const isSelfService = booking?.service_mode === 'self_service';

  const nextTransition = useMemo(() => {
    if (!booking || !isSelfService) return null;

    if (
      booking.status === 'assigned' ||
      (booking.status === 'pending' && Boolean(booking.assigned_machine_id))
    ) {
      return {
        nextStatus: 'in_progress' as BookingStatus,
        actionTitle: 'Start Washing Cycle',
        buttonLabel: 'Start Washing Cycle',
        icon: 'play' as const,
      };
    }

    if (
      booking.status === 'in_progress' ||
      booking.status === 'washing' ||
      booking.status === 'drying'
    ) {
      return {
        nextStatus: 'ready_for_pickup' as BookingStatus,
        actionTitle: 'Set Ready for Pickup',
        buttonLabel: 'Set Ready',
        icon: 'package' as const,
      };
    }

    if (booking.status === 'ready_for_pickup') {
      return {
        nextStatus: 'completed' as BookingStatus,
        actionTitle: 'Complete Handover',
        buttonLabel: 'Complete Handover',
        icon: 'check' as const,
      };
    }

    return null;
  }, [booking, isSelfService]);

  const handleRefresh = useCallback(async () => {
    if (bookingId) {
      setIsManualRefreshing(true);
      try {
        await loadBooking(bookingId, { force: true });
      } finally {
        setIsManualRefreshing(false);
      }
    }
  }, [bookingId, loadBooking]);

  const handleCallStore = useCallback(() => {
    const storePhone = '09171234567';
    Linking.openURL(`tel:${storePhone}`).catch(() => {
      toast.info('Store Hotline', {
        description: `Please call our counter hotline at ${storePhone}.`,
      });
    });
  }, []);

  const handleMessageStore = useCallback(() => {
    if (!booking?.assigned_staff_id) {
      toast.info('Staff Not Assigned', {
        description:
          'You will be able to message the staff once your laundry booking has been claimed.',
      });
      return;
    }

    // Navigate immediately — the chat screen resolves (or creates) the
    // conversation while showing a skeleton, so the tap never waits on network.
    router.push({
      pathname: '/(customer)/chat/[id]',
      params: { id: 'new', peerId: String(booking.assigned_staff_id) },
    });
  }, [booking, router]);

  const handleCancelBooking = useCallback(() => {
    if (!booking) return;

    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel booking #${booking.booking_code}? Any reserved items will be restocked.`,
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
  }, [booking, cancelBooking]);

  const handleConfirmAdvance = async () => {
    if (!booking || !nextTransition) return;

    try {
      await advanceBookingStatus(
        booking.id,
        nextTransition.nextStatus,
        statusNotes.trim() ? statusNotes.trim() : undefined,
      );
      toast.success('Stage advanced', {
        description: `Booking #${booking.booking_code} moved to ${
          STATUS_CONFIG[nextTransition.nextStatus]?.label || nextTransition.nextStatus
        }.`,
      });
      setStatusNotes('');
      setShowStatusModal(false);
    } catch (err) {
      toast.error('Update failed', {
        description: err instanceof Error ? err.message : 'Could not advance booking stage.',
      });
    }
  };

  if ((isLoading || isRefreshing) && !booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC]">
        <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
          <View className="h-11 w-11 rounded-full bg-slate-100" />
          <View className="items-center" style={{ gap: 6 }}>
            <View className="h-2.5 w-16 rounded-full bg-slate-100" />
            <View className="h-4 w-28 rounded-full bg-slate-100" />
          </View>
          <View className="h-11 w-11 rounded-full bg-slate-100" />
        </View>
        <DetailSkeleton />
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] items-center justify-center px-6">
        <View className="h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 border border-rose-200">
          <Feather name="alert-circle" size={32} color="#E11D48" />
        </View>
        <Text className="mt-4 text-xl font-black text-slate-900">Ticket Not Found</Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500">
          This laundry ticket could not be loaded or is not accessible.
        </Text>
        <Button
          label="Back to Laundry"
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
          className="h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200"
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-slate-400">
            Laundry Ticket
          </Text>
          <Text className="text-base font-black text-slate-900 tracking-tight">
            {booking.booking_code}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleRefresh}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200"
        >
          <Feather name="rotate-cw" size={18} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        style={{ flex: 1, flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={handleRefresh}
            tintColor="#01B5E5"
            colors={['#01B5E5']}
          />
        }
      >
        {/* Error notification bar if any */}
        {error ? (
          <TouchableOpacity
            onPress={clearError}
            className="mx-5 mt-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"
            style={shadows.card}
          >
            <View className="flex-row items-center">
              <Feather name="alert-circle" size={16} color="#BE123C" />
              <Text className="ml-2 flex-1 text-xs font-bold text-rose-800">{error}</Text>
              <Text className="text-[10px] font-bold text-rose-500">Dismiss</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* Customer Status Hero Card */}
        <BookingHeroCard
          booking={booking}
          onCall={handleCallStore}
          onMessage={handleMessageStore}
        />

        {/* Vertical Timeline Stepper */}
        <BookingStageStepper booking={booking} />

        {/* Itemized specifications & financials */}
        <BookingSpecsCard booking={booking} />
      </ScrollView>

      {/* Sticky Bottom Operational Action Bar (Same format as staff) */}
      {nextTransition ? (
        <View
          style={[
            shadows.modal,
            {
              backgroundColor: '#FFFFFF',
              borderTopWidth: 1,
              borderTopColor: '#E2E8F0',
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === 'android' ? 14 : 8),
              flexShrink: 0,
            },
          ]}
        >
          <Button
            label={nextTransition.buttonLabel}
            size="lg"
            loading={isMutating}
            onPress={() => setShowStatusModal(true)}
            className="w-full bg-primary"
            leftIcon={<Feather name={nextTransition.icon} size={18} color="#FFFFFF" />}
          />
        </View>
      ) : booking && booking.status === 'pending' ? (
        <View
          style={[
            shadows.modal,
            {
              backgroundColor: '#FFFFFF',
              borderTopWidth: 1,
              borderTopColor: '#E2E8F0',
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === 'android' ? 14 : 8),
              flexShrink: 0,
            },
          ]}
        >
          <Button
            label="Cancel Booking Request"
            variant="outline"
            size="lg"
            loading={isMutating}
            onPress={handleCancelBooking}
            className="w-full border-rose-200 bg-rose-50"
            leftIcon={<Feather name="x-circle" size={18} color="#BE123C" />}
          />
        </View>
      ) : null}

      {/* Confirmation modal for advancing stage (self-service only) */}
      {isSelfService && nextTransition && (
        <BaseModal
          visible={showStatusModal}
          onClose={() => setShowStatusModal(false)}
          variant="dialog"
          title="Advance Stage"
          footer={
            <View className="mt-5 flex-row gap-2.5">
              <Button
                label="Cancel"
                variant="outline"
                size="md"
                className="flex-1"
                onPress={() => setShowStatusModal(false)}
              />
              <Button
                label="Confirm & Advance"
                size="md"
                loading={isMutating}
                className="flex-1"
                onPress={handleConfirmAdvance}
              />
            </View>
          }
        >
          <Text className="text-xs font-medium text-slate-500 leading-5">
            Confirm moving booking{' '}
            <Text className="font-bold text-slate-900">{booking.booking_code}</Text> to{' '}
            <Text className="font-bold text-primary">
              {STATUS_CONFIG[nextTransition.nextStatus]?.label || nextTransition.nextStatus}
            </Text>
            .
          </Text>

          <View className="mt-4">
            <Text className="mb-1.5 text-xs font-bold text-slate-700">
              Customer Notes (Optional)
            </Text>
            <TextInput
              value={statusNotes}
              onChangeText={setStatusNotes}
              placeholder="e.g., Wash cycle finished, clothes unloaded from bay"
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              className="min-h-[80px] rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-800"
            />
          </View>
        </BaseModal>
      )}
    </View>
  );
}
