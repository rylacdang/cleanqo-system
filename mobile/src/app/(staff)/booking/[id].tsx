import { themeStyle, themeColor, themeBarStyle, useTheme } from '@/theme';
import { useOperationGuard } from '@/hooks/use-operation-guard';
import { PickupReview } from '@/features/shared/booking/components/pickup-delay-notice';
import { BookingReviewCard } from '@/features/shared/review/components/booking-review-card';
import { useOperationStore } from '@/store/use-operation-store';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useCallback, useMemo, useState } from 'react';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import {
  Linking,
  Platform,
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
import { shadows } from '@/constants/shadows';
import { Button } from '@/components/ui/button';
import { DetailSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/sonner';
import { BookingHeroCard, BookingSpecsCard } from '@/features/staff/booking';
import {
  BookingStageStepper,
  getNextBookingTransition,
  getMachineStartBlockReason,
  getInterruptedCycle,
  STATUS_CONFIG,
  isWaitingForMachine,
  useMachineAssignmentRefresh,
} from '@/features/shared/booking';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { Booking } from '@/types/booking';
import { ReceiveLaundryModal } from '@/features/staff/booking/components/receive-laundry-modal';
import { useAuthStore } from '@/store/use-auth-store';

export default function StaffBookingDetailScreen() {
  useTheme();
  const { t } = useTranslation();
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
  const ensureOperationOpen = useOperationGuard();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = Number(id);
  const insets = useSafeAreaInsets();

  const [showReceive, setShowReceive] = useState(false);
  const handleOpenReceive = () => {
    if (!ensureOperationOpen()) return;
    setShowReceive(true);
  };
  const staffId = useAuthStore((state) => state.user?.id);
  const {
    selectedBooking,
    queue,
    isLoading,
    isRefreshing,
    isMutating,
    error,
    loadBooking,
    claimBooking,
    updateStatus,
    clearError,
  } = useStaffBookingStore();

  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // Sync / refresh booking data
  useScreenFocusEffect(
    useCallback(() => {
      if (bookingId && Number.isFinite(bookingId)) {
        loadBooking(bookingId, { force: true }).catch(() => undefined);
      }
    }, [bookingId, loadBooking]),
  );

  // Read authoritative booking from store
  const booking: Booking | null = useMemo(() => {
    if (selectedBooking && selectedBooking.id === bookingId) {
      return selectedBooking;
    }
    const fromQueue = queue.find((b) => b.id === bookingId);
    return fromQueue || selectedBooking || null;
  }, [selectedBooking, queue, bookingId]);
  useMachineAssignmentRefresh(
    Boolean(
      booking?.id === bookingId &&
      (isWaitingForMachine(booking) ||
        ['washing', 'drying', 'in_progress'].includes(booking.status)),
    ) &&
      !showReceive &&
      !isMutating,
    () => loadBooking(bookingId, { force: true }),
  );

  const awaitingIntake =
    booking?.intake_status === 'awaiting_intake' && booking?.status === 'pending';
  const canCorrectIntake =
    booking?.intake_status === 'confirmed' &&
    booking?.assigned_staff_id === staffId &&
    booking?.payment_status === 'unpaid' &&
    ['assigned', 'pending'].includes(booking?.status ?? '');
  const isSelfService = booking?.service_mode === 'self_service';
  const interruptedCycle = booking ? getInterruptedCycle(booking) : null;
  const nextTransition = useMemo(() => {
    if (!booking || isSelfService || booking.intake_status === 'awaiting_intake') return null;
    return getNextBookingTransition(booking);
  }, [booking, isSelfService]);
  const machineBlockReason = booking
    ? getMachineStartBlockReason(booking, nextTransition?.nextStatus)
    : null;

  const isUnassigned =
    !awaitingIntake &&
    booking?.status === 'pending' &&
    !booking?.assigned_staff_id &&
    booking?.service_mode === 'drop_off';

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

  const handleCallCustomer = useCallback(() => {
    const phone = booking?.customer_phone?.trim();
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(() => {
        toast.info(t('Unable to open phone app'), {
          description: t('Please call {value1} manually.', {
            value1: phone,
          }),
        });
      });
    }
  }, [booking, t]);

  const handleMessageCustomer = useCallback(() => {
    if (!booking?.customer_id) {
      toast.info(t('Walk-in Booking'), {
        description: t(
          'This booking is for a walk-in guest without a mobile account. Please call them directly.',
        ),
      });
      return;
    }

    // Navigate immediately — the chat screen resolves (or creates) the
    // conversation while showing a skeleton, so the tap never waits on network.
    router.push({
      pathname: '/(staff)/chat/[id]',
      params: { id: 'new', peerId: String(booking.customer_id) },
    });
  }, [booking, router, t]);

  const handleClaim = async () => {
    if (!booking) return;
    if (awaitingIntake) {
      handleOpenReceive();
      return;
    }
    try {
      await claimBooking(booking.id);
      toast.success(t('Booking claimed'), {
        description: t('{value1} is now assigned to you.', { value1: booking.booking_code }),
      });
    } catch {
      toast.error(t('Claim failed'), {
        description:
          useStaffBookingStore.getState().error || t('Could not claim this booking at this time.'),
      });
    }
  };

  const handleAdvanceStatus = async () => {
    if (!booking || !nextTransition || machineBlockReason || isMutating) return;
    if (!ensureOperationOpen()) return;

    try {
      await updateStatus(booking.id, {
        status: nextTransition.nextStatus,
      });
      toast.success(t(interruptedCycle ? 'Cycle restarted' : 'Status updated'), {
        description: interruptedCycle
          ? t('A fresh cycle has started.')
          : t('Booking advanced to {value1}.', {
              value1: STATUS_CONFIG[nextTransition.nextStatus]?.label || nextTransition.nextStatus,
            }),
      });
    } catch {
      toast.error(t('Update failed'), {
        description: useStaffBookingStore.getState().error || t('Failed to update booking status.'),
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
          {t('Booking Not Found')}
        </Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
          {t('This booking ticket could not be loaded or is not accessible.')}
        </Text>
        <Button
          disabled={operationClosed}
          label={t('Go back to queue')}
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

      {/* Top app bar - completely transparent, floating controls */}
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
            {t('Booking Ticket')}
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
        style={{ flex: 1, flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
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
        {/* Error notification bar */}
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

        {booking.status === 'completed' && (
          <BookingReviewCard
            key={`${booking.id}-${booking.review?.updated_at ?? 'new'}`}
            booking={booking}
          />
        )}

        {/* Unified Status & Customer Hero Card (Status, Customer Contact Hub, Bay & Staff chips) */}
        <PickupReview booking={booking} />
        <BookingHeroCard
          booking={booking}
          onCallCustomer={handleCallCustomer}
          onMessageCustomer={handleMessageCustomer}
        />

        {/* Pure Vertical Animated Timeline Stepper (Grab/Foodpanda style) */}
        <BookingStageStepper booking={booking} />

        {/* Itemized specifications & financials */}
        <BookingSpecsCard
          booking={booking}
          onCorrectIntake={canCorrectIntake ? handleOpenReceive : undefined}
          isMutating={isMutating}
        />
        {booking.status !== 'completed' && (
          <BookingReviewCard
            key={`${booking.id}-${booking.review?.updated_at ?? 'new'}`}
            booking={booking}
          />
        )}
      </ScrollView>
      {showReceive && (
        <ReceiveLaundryModal booking={booking} onClose={() => setShowReceive(false)} />
      )}

      {/* Sticky bottom: Laundry intake and drop-off actions */}
      {awaitingIntake || (!isSelfService && (nextTransition || isUnassigned)) ? (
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
            label={
              awaitingIntake
                ? t('Receive laundry')
                : isUnassigned
                  ? t('Claim Booking')
                  : (machineBlockReason ?? nextTransition!.buttonLabel)
            }
            size="lg"
            loading={isMutating}
            disabled={
              (isUnassigned && operationClosed) ||
              (!awaitingIntake && !isUnassigned && !operationClosed && !!machineBlockReason)
            }
            accessibilityState={{
              disabled:
                isMutating ||
                (isUnassigned && operationClosed) ||
                (!awaitingIntake && !isUnassigned && !operationClosed && !!machineBlockReason),
            }}
            onPress={() => {
              if (awaitingIntake) {
                handleOpenReceive();
              } else if (isUnassigned) {
                handleClaim();
              } else {
                handleAdvanceStatus();
              }
            }}
            className="w-full bg-primary"
            leftIcon={
              <Feather
                name={awaitingIntake ? 'inbox' : isUnassigned ? 'check' : nextTransition!.icon}
                size={18}
                color={themeColor('#FFFFFF')}
              />
            }
          />
        </View>
      ) : null}
    </View>
  );
}
