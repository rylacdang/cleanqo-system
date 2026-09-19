import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { toast } from '@/components/ui/sonner';
import { BookingHeroCard, BookingSpecsCard } from '@/features/staff/booking';
import { BookingStageStepper, NEXT_TRANSITIONS, STATUS_CONFIG } from '@/features/shared/booking';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { Booking } from '@/types/booking';

export default function StaffBookingDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = Number(id);
  const insets = useSafeAreaInsets();

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusNotes, setStatusNotes] = useState('');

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

  const isSelfService = booking?.service_mode === 'self_service';
  const nextTransition = booking && !isSelfService ? NEXT_TRANSITIONS[booking.status] : null;
  const isUnassigned =
    booking?.status === 'pending' &&
    !booking?.assigned_staff_id &&
    booking?.service_mode === 'drop_off';

  const handleConfirmAdvance = async () => {
    await handleAdvanceStatus(statusNotes);
    setStatusNotes('');
    setShowStatusModal(false);
  };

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

  const handleMessageCustomer = useCallback(() => {
    toast.info('Customer messaging coming soon', {
      description: 'In-app chat between staff and customer will be available in a future update.',
    });
  }, []);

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
      <SafeAreaView className="flex-1 bg-[#F8FAFC] items-center justify-center">
        <ActivityIndicator size="large" color="#01B5E5" />
        <Text className="mt-3 text-sm font-bold text-slate-500">Loading booking details...</Text>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] items-center justify-center px-6">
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

  return (
    <View className="flex-1 bg-[#F8FAFC]" style={{ flex: 1, paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />

      {/* Top app bar - completely transparent, floating controls */}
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
            Booking Ticket
          </Text>
          <Text className="text-base font-black text-slate-900 tracking-tight">
            {booking.booking_code}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleRefresh}
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center rounded-full bg-white border border-slate-200"
        >
          <Feather name="rotate-cw" size={16} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        style={{ flex: 1, flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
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

        {/* Unified Status & Customer Hero Card (Status, Customer Contact Hub, Bay & Staff chips) */}
        <BookingHeroCard
          booking={booking}
          onCallCustomer={handleCallCustomer}
          onMessageCustomer={handleMessageCustomer}
        />

        {/* Pure Vertical Animated Timeline Stepper (Grab/Foodpanda style) */}
        <BookingStageStepper booking={booking} />

        {/* Itemized specifications & financials */}
        <BookingSpecsCard booking={booking} />
      </ScrollView>

      {/* Sticky bottom: Operational action bar for drop-offs OR Self-service monitoring badge */}
      {isSelfService ? (
        <View
          style={[
            shadows.card,
            {
              backgroundColor: '#FAF5FF',
              borderTopWidth: 1,
              borderTopColor: '#E9D5FF',
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === 'android' ? 14 : 8),
              flexShrink: 0,
            },
          ]}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 pr-2">
              <View className="h-8 w-8 items-center justify-center rounded-xl bg-purple-100 mr-2.5">
                <Feather name="activity" size={15} color="#7C3AED" />
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-black uppercase tracking-wider text-purple-700">
                  Self-Service Session
                </Text>
                <Text className="text-xs font-bold text-slate-800" numberOfLines={1}>
                  Customer Managed (DIY) • Monitoring Only
                </Text>
              </View>
            </View>
            <View className="rounded-full bg-purple-200/80 px-2.5 py-1">
              <Text className="text-[10px] font-black text-purple-900">Read-only</Text>
            </View>
          </View>
        </View>
      ) : nextTransition || isUnassigned ? (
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
            label={isUnassigned ? 'Claim Booking' : nextTransition!.buttonLabel}
            size="lg"
            loading={isMutating}
            onPress={() => {
              if (isUnassigned) {
                handleClaim();
              } else {
                setShowStatusModal(true);
              }
            }}
            className="w-full bg-primary"
            leftIcon={
              <Feather
                name={isUnassigned ? 'check' : nextTransition!.icon}
                size={18}
                color="#FFFFFF"
              />
            }
          />
        </View>
      ) : null}

      {/* Confirmation modal for advancing stage */}
      {nextTransition && (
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
              Operational Notes (Optional)
            </Text>
            <TextInput
              value={statusNotes}
              onChangeText={setStatusNotes}
              placeholder="e.g., Wash cycle complete, packaged in bag #2"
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
