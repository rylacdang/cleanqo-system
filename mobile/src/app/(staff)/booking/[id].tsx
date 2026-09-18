import React, { useCallback, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';
import {
  BookingCustomerCard,
  BookingSpecsCard,
  BookingStageActions,
} from '@/features/staff/booking';
import { BookingStageStepper, STATUS_CONFIG } from '@/features/shared/booking';
import { NEXT_TRANSITIONS } from '@/features/staff/booking/constants/booking-detail';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { Booking } from '@/types/booking';

export default function StaffBookingDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = Number(id);

  const {
    selectedBooking,
    queue,
    isLoading,
    isMutating,
    error,
    loadBooking,
    claimBooking,
    updateStatus,
    clearError,
  } = useStaffBookingStore();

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
    const fromQueue = queue.find((b) => b.id === bookingId);
    return fromQueue || selectedBooking || null;
  }, [selectedBooking, queue, bookingId]);

  const handleRefresh = useCallback(() => {
    if (bookingId) {
      loadBooking(bookingId).catch(() => undefined);
    }
  }, [bookingId, loadBooking]);

  const handleCallCustomer = useCallback(() => {
    if (booking?.customer_phone) {
      Linking.openURL(`tel:${booking.customer_phone}`).catch(() => {
        toast.info('Unable to open phone app', {
          description: `Please call ${booking.customer_phone} manually.`,
        });
      });
    }
  }, [booking]);

  const handleClaim = async () => {
    if (!booking) return;
    try {
      await claimBooking(booking.id);
      toast.success('Booking claimed', {
        description: `${booking.booking_code} is now assigned to you.`,
      });
    } catch {
      toast.error('Claim failed', {
        description:
          useStaffBookingStore.getState().error || 'Could not claim this booking at this time.',
      });
    }
  };

  const handleAdvanceStatus = async (notes: string) => {
    if (!booking) return;
    const transition = NEXT_TRANSITIONS[booking.status];
    if (!transition) return;

    try {
      await updateStatus(booking.id, {
        status: transition.nextStatus,
        notes: notes.trim() || undefined,
      });
      toast.success('Status updated', {
        description: `Booking advanced to ${STATUS_CONFIG[transition.nextStatus]?.label || transition.nextStatus}.`,
      });
    } catch {
      toast.error('Update failed', {
        description: useStaffBookingStore.getState().error || 'Failed to update booking status.',
      });
    }
  };

  if (isLoading && !booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F4F6F9] items-center justify-center">
        <ActivityIndicator size="large" color="#01B5E5" />
        <Text className="mt-3 text-sm font-bold text-slate-500">Loading booking details...</Text>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F4F6F9] items-center justify-center px-6">
        <View className="h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 border border-rose-200">
          <Feather name="alert-circle" size={32} color="#E11D48" />
        </View>
        <Text className="mt-4 text-xl font-black text-slate-900">Booking Not Found</Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500">
          This booking ticket could not be loaded or is not accessible.
        </Text>
        <Button
          label="Go back to queue"
          variant="outline"
          size="md"
          className="mt-6"
          onPress={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const currentStatusConfig = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* Top app bar */}
      <View
        className="flex-row items-center justify-between border-b border-slate-200/70 bg-white px-5 py-3.5"
        style={shadows.compact}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100"
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-primary">
            Booking Ticket
          </Text>
          <Text className="text-base font-black text-slate-900 tracking-tight">
            {booking.booking_code}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: '/(staff)/booking/audit-trail',
              params: { id: String(booking.id) },
            })
          }
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100"
        >
          <Feather name="clock" size={18} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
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
        {/* Error notification bar */}
        {error ? (
          <TouchableOpacity
            onPress={clearError}
            className="mx-5 mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4"
            style={shadows.card}
          >
            <View className="flex-row items-center">
              <Feather name="alert-circle" size={16} color="#BE123C" />
              <Text className="ml-2 flex-1 text-xs font-bold text-rose-800">{error}</Text>
              <Text className="text-[10px] font-bold text-rose-500">Dismiss</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* Hero status card */}
        <View
          className="mx-5 mt-4 overflow-hidden rounded-[26px] bg-white p-5 border border-slate-100"
          style={shadows.card}
        >
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <View
                className="self-start rounded-full px-3 py-1 mb-2.5 border"
                style={{
                  backgroundColor: currentStatusConfig.background,
                  borderColor: currentStatusConfig.borderColor,
                }}
              >
                <View className="flex-row items-center flex-nowrap" style={{ flexShrink: 0 }}>
                  <Feather
                    name={currentStatusConfig.icon}
                    size={12}
                    color={currentStatusConfig.color}
                  />
                  <Text
                    numberOfLines={1}
                    className="ml-1.5 text-[11px] font-black uppercase"
                    style={{
                      color: currentStatusConfig.color,
                      includeFontPadding: false,
                    }}
                  >
                    {booking.status_label || currentStatusConfig.label}
                  </Text>
                </View>
              </View>

              <Text className="text-2xl font-black text-slate-900 tracking-tight">
                {currentStatusConfig.label}
              </Text>
              <Text className="mt-1 text-xs font-medium text-slate-500 leading-4">
                {currentStatusConfig.description}
              </Text>
            </View>

            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
              <Feather name="layers" size={26} color="#01B5E5" />
            </View>
          </View>

          {/* Machine and staff pill strip */}
          <View className="mt-4 flex-row flex-wrap gap-2 border-t border-slate-100 pt-3.5">
            <View className="flex-row items-center rounded-xl bg-slate-50 px-3 py-1.5 border border-slate-100">
              <Feather name="disc" size={13} color="#01B5E5" />
              <Text className="ml-1.5 text-xs font-bold text-slate-700">
                {booking.assigned_machine
                  ? `${booking.assigned_machine.name} (${booking.assigned_machine.code})`
                  : 'Machine: Not assigned'}
              </Text>
            </View>

            <View className="flex-row items-center rounded-xl bg-slate-50 px-3 py-1.5 border border-slate-100">
              <Feather name="user" size={13} color="#64748B" />
              <Text className="ml-1.5 text-xs font-bold text-slate-700">
                {booking.assigned_staff?.name
                  ? `Staff: ${booking.assigned_staff.name}`
                  : 'Staff: Unassigned'}
              </Text>
            </View>
          </View>
        </View>

        {/* Visual status progression stepper */}
        <BookingStageStepper booking={booking} />

        {/* Actions bar and advance modal */}
        <BookingStageActions
          booking={booking}
          isMutating={isMutating}
          onClaim={handleClaim}
          onAdvanceStatus={handleAdvanceStatus}
          onCallCustomer={handleCallCustomer}
        />

        {/* Customer and contact information */}
        <BookingCustomerCard booking={booking} onCallCustomer={handleCallCustomer} />

        {/* Booking specifications and financials */}
        <BookingSpecsCard booking={booking} />
      </ScrollView>
    </SafeAreaView>
  );
}
