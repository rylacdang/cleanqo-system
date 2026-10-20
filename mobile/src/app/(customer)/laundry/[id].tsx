import { themeKeyboardAppearance, themeStyle, themeColor, themeBarStyle, useTheme } from '@/theme';
import { PickupDelayNotice } from '@/features/shared/booking/components/pickup-delay-notice';
import { useOperationStore } from '@/store/use-operation-store';
import { useTranslation, localizeSystemError } from '@/localization';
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
import {
  BookingStageStepper,
  getSelfServiceTransition,
  getInterruptedCycle,
  isWaitingForMachine,
  useMachineAssignmentRefresh,
} from '@/features/shared/booking';
import { useCustomerBookingStore } from '@/store/use-customer-booking-store';
import { Booking } from '@/types/booking';
import { getCustomerBookingStatusLabel } from '@/features/customer/laundry/utils/booking-labels';

export default function CustomerLaundryDetailScreen() {
  useTheme();
  const { t } = useTranslation();
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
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
  useMachineAssignmentRefresh(
    Boolean(
      booking?.id === bookingId &&
      (isWaitingForMachine(booking) ||
        ['washing', 'drying', 'in_progress'].includes(booking.status)),
    ) &&
      !showStatusModal &&
      !isMutating,
    () => loadBooking(bookingId, { force: true }),
  );

  const isSelfService = booking?.service_mode === 'self_service';
  const interruptedCycle = booking ? getInterruptedCycle(booking) : null;

  const nextTransition = useMemo(() => {
    if (!booking || !isSelfService) return null;
    return getSelfServiceTransition(booking);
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

  const handleCallStaff = useCallback(() => {
    const phone = booking?.assigned_staff?.phone?.trim();
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => {
      toast.info(t('Unable to open phone app'), {
        description: t('Please call {value1} manually.', { value1: phone }),
      });
    });
  }, [booking?.assigned_staff?.phone, t]);

  const handleMessageStore = useCallback(() => {
    if (!booking?.assigned_staff_id) {
      toast.info(t('Staff Not Assigned'), {
        description: t(
          'You will be able to message the staff once your laundry booking has been claimed.',
        ),
      });
      return;
    }

    // Navigate immediately — the chat screen resolves (or creates) the
    // conversation while showing a skeleton, so the tap never waits on network.
    router.push({
      pathname: '/(customer)/chat/[id]',
      params: {
        id: 'new',
        peerId: String(booking.assigned_staff_id),
        bookingCode: booking.booking_code,
      },
    });
  }, [booking, router, t]);

  const handleCancelBooking = useCallback(() => {
    if (!booking) return;

    Alert.alert(
      t('Cancel Booking'),
      t(
        'Are you sure you want to cancel booking #{value1}? Any reserved items will be restocked.',
        { value1: booking.booking_code },
      ),
      [
        { text: t('Keep Booking'), style: 'cancel' },
        {
          text: t('Yes, Cancel'),
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelBooking(booking.id);
              toast.success(t('Booking cancelled'), {
                description: t('Order #{value1} has been cancelled.', {
                  value1: booking.booking_code,
                }),
              });
            } catch (err) {
              toast.error(t('Cancellation failed'), {
                description: err instanceof Error ? err.message : t('Could not cancel booking.'),
              });
            }
          },
        },
      ],
    );
  }, [booking, cancelBooking, t]);

  const handleConfirmAdvance = async () => {
    if (!booking || !nextTransition) return;

    try {
      await advanceBookingStatus(
        booking.id,
        nextTransition.nextStatus,
        statusNotes.trim() ? statusNotes.trim() : undefined,
      );
      toast.success(t(interruptedCycle ? 'Cycle restarted' : 'Stage advanced'), {
        description: interruptedCycle
          ? t('A fresh cycle has started.')
          : t('Booking #{value1} moved to {value2}.', {
              value1: booking.booking_code,
              value2: getCustomerBookingStatusLabel(booking, nextTransition.nextStatus),
            }),
      });
      setStatusNotes('');
      setShowStatusModal(false);
    } catch (err) {
      toast.error(t('Update failed'), {
        description: err instanceof Error ? err.message : t('Could not advance booking stage.'),
      });
    }
  };

  if ((isLoading || isRefreshing) && !booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]">
        <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
          <View className="h-11 w-11 rounded-full bg-slate-100 dark:bg-slate-800" />
          <View className="items-center" style={{ gap: 6 }}>
            <View className="h-2.5 w-16 rounded-full bg-slate-100 dark:bg-slate-800" />
            <View className="h-4 w-28 rounded-full bg-slate-100 dark:bg-slate-800" />
          </View>
          <View className="h-11 w-11 rounded-full bg-slate-100 dark:bg-slate-800" />
        </View>
        <DetailSkeleton />
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8FAFC] items-center justify-center px-6 dark:bg-[#020617]">
        <View className="h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 border border-rose-200 dark:bg-rose-950 dark:border-rose-800">
          <Feather name="alert-circle" size={32} color={themeColor('#E11D48')} />
        </View>
        <Text className="mt-4 text-xl font-black text-slate-900 dark:text-slate-100">
          {t('Ticket Not Found')}
        </Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
          {t('This laundry ticket could not be loaded or is not accessible.')}
        </Text>
        <Button
          label={t('Back to Laundry')}
          variant="outline"
          size="md"
          className="mt-6"
          onPress={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  return (
    <View
      className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]"
      style={{ flex: 1, paddingTop: insets.top }}
    >
      <StatusBar barStyle={themeBarStyle('dark-content')} />

      {/* Top app bar */}
      <View className="flex-row items-center justify-between px-5 pt-2 pb-2">
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700"
        >
          <Feather name="arrow-left" size={20} color={themeColor('#0F172A')} />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-slate-400 dark:text-slate-400">
            {t('Laundry Ticket')}
          </Text>
          <Text className="text-base font-black text-slate-900 tracking-tight dark:text-slate-100">
            {booking.booking_code}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleRefresh}
          activeOpacity={0.7}
          className="h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700"
        >
          <Feather name="rotate-cw" size={18} color={themeColor('#0F172A')} />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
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
        {/* Error notification bar if any */}
        {error ? (
          <TouchableOpacity
            onPress={clearError}
            className="mx-5 mt-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950"
            style={themeStyle(shadows.card)}
          >
            <View className="flex-row items-center">
              <Feather name="alert-circle" size={16} color={themeColor('#BE123C')} />
              <Text className="ml-2 flex-1 text-xs font-bold text-rose-800 dark:text-rose-300">
                {localizeSystemError(error)}
              </Text>
              <Text className="text-[10px] font-bold text-rose-500">{t('Dismiss')}</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* Customer Status Hero Card */}
        <PickupDelayNotice booking={booking} className="mx-5 mt-3" />
        <BookingHeroCard
          booking={booking}
          onCall={handleCallStaff}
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
          style={themeStyle([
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
          ])}
        >
          <Button
            disabled={operationClosed}
            label={nextTransition.buttonLabel}
            size="lg"
            loading={isMutating}
            onPress={() => setShowStatusModal(true)}
            className="w-full bg-primary"
            leftIcon={
              <Feather name={nextTransition.icon} size={18} color={themeColor('#FFFFFF')} />
            }
          />
        </View>
      ) : booking && booking.status === 'pending' ? (
        <View
          style={themeStyle([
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
          ])}
        >
          <Button
            label={t('Cancel Booking Request')}
            variant="outline"
            size="lg"
            loading={isMutating}
            onPress={handleCancelBooking}
            className="w-full border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-950"
            leftIcon={<Feather name="x-circle" size={18} color={themeColor('#BE123C')} />}
          />
        </View>
      ) : null}

      {/* Confirmation modal for advancing stage (self-service only) */}
      {isSelfService && nextTransition && (
        <BaseModal
          visible={showStatusModal}
          onClose={() => setShowStatusModal(false)}
          variant="dialog"
          title={nextTransition.actionTitle}
          footer={
            <View className="mt-5 flex-row gap-2.5">
              <Button
                label={t('Cancel')}
                variant="outline"
                size="md"
                className="flex-1"
                onPress={() => setShowStatusModal(false)}
              />
              <Button
                disabled={operationClosed}
                label={t('Confirm')}
                size="md"
                loading={isMutating}
                className="flex-1"
                onPress={handleConfirmAdvance}
              />
            </View>
          }
        >
          {!interruptedCycle && (
            <Text className="text-xs font-medium text-slate-500 leading-5 dark:text-slate-400">
              {t('Confirm moving booking')}{' '}
              <Text className="font-bold text-slate-900 dark:text-slate-100">
                {booking.booking_code}
              </Text>{' '}
              {t('to')}{' '}
              <Text className="font-bold text-primary">
                {getCustomerBookingStatusLabel(booking, nextTransition.nextStatus)}
              </Text>
              .
            </Text>
          )}
          <Text className="mt-2 text-xs font-medium text-slate-500 leading-5 dark:text-slate-400">
            {nextTransition.promptMessage}
          </Text>

          <View className="mt-4">
            <Text className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              {t('Customer Notes (Optional)')}
            </Text>
            <TextInput
              keyboardAppearance={themeKeyboardAppearance()}
              value={statusNotes}
              onChangeText={setStatusNotes}
              placeholder={t('e.g., Wash cycle finished, clothes unloaded from bay')}
              placeholderTextColor={themeColor('#94A3B8')}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              className="min-h-[80px] rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            />
          </View>
        </BaseModal>
      )}
    </View>
  );
}
