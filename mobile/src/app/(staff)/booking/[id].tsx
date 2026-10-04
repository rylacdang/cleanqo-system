import { useOperationGuard } from '@/hooks/use-operation-guard';
import { PickupReview } from '@/features/shared/booking/components/pickup-delay-notice';
import { useOperationStore } from '@/store/use-operation-store';
import { useTranslation, localizeSystemError } from '@/localization';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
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
import { BookingHeroCard, BookingSpecsCard } from '@/features/staff/booking';
import {
  BookingStageStepper,
  getNextBookingTransition,
  getMachineStartBlockReason,
  STATUS_CONFIG,
  isWaitingForMachine,
  useMachineAssignmentRefresh,
} from '@/features/shared/booking';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { useStaffMachineStore } from '@/store/use-staff-machine-store';
import { Booking } from '@/types/booking';
import { ReceiveLaundryModal } from '@/features/staff/booking/components/receive-laundry-modal';
import { useAuthStore } from '@/store/use-auth-store';

export default function StaffBookingDetailScreen() {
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
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusNotes, setStatusNotes] = useState('');
  const [selectedDryerId, setSelectedDryerId] = useState<number | null>(null);

  const { machines, loadMachines } = useStaffMachineStore();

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
  useMachineAssignmentRefresh(
    Boolean(booking?.id === bookingId && isWaitingForMachine(booking)) &&
      !showStatusModal &&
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
  const nextTransition = useMemo(() => {
    if (!booking || isSelfService || booking.intake_status === 'awaiting_intake') return null;
    return getNextBookingTransition(booking);
  }, [booking, isSelfService]);
  const machineBlockReason = booking
    ? getMachineStartBlockReason(booking, nextTransition?.nextStatus)
    : null;

  const availableDryers = useMemo(() => {
    return machines.filter(
      (m) =>
        (m.type === 'dryer' || m.code.startsWith('D')) &&
        (m.status === 'available' ||
          (Boolean(booking?.assigned_dryer_id) && m.id === booking?.assigned_dryer_id)),
    );
  }, [machines, booking?.assigned_dryer_id]);

  const isUnassigned =
    !awaitingIntake &&
    booking?.status === 'pending' &&
    !booking?.assigned_staff_id &&
    booking?.service_mode === 'drop_off';

  const handleOpenAdvanceModal = useCallback(() => {
    if (machineBlockReason) return;
    if (nextTransition?.nextStatus === 'drying') {
      loadMachines().catch(() => undefined);
      if (
        booking?.assigned_dryer_id &&
        availableDryers.some((d) => d.id === booking.assigned_dryer_id)
      ) {
        setSelectedDryerId(booking.assigned_dryer_id);
      } else if (availableDryers.length > 0) {
        setSelectedDryerId(availableDryers[0].id);
      } else {
        setSelectedDryerId(null);
      }
    }
    setShowStatusModal(true);
  }, [nextTransition, loadMachines, booking, availableDryers, machineBlockReason]);

  const handleConfirmAdvance = async () => {
    if (machineBlockReason) return;
    if (nextTransition?.nextStatus === 'drying' && !selectedDryerId) {
      toast.error(t('No Dryer Selected'), {
        description: t('Please select an available dryer bay to start drying.'),
      });
      return;
    }
    await handleAdvanceStatus(statusNotes, selectedDryerId || undefined);
    setStatusNotes('');
    setSelectedDryerId(null);
    setShowStatusModal(false);
  };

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
    if (booking?.customer_phone) {
      Linking.openURL(`tel:${booking.customer_phone}`).catch(() => {
        toast.info(t('Unable to open phone app'), {
          description: t('Please call {value1} manually.', {
            value1: booking.customer_phone ?? '',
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

  const handleAdvanceStatus = async (notes: string, machineId?: number) => {
    if (!booking || !nextTransition || machineBlockReason) return;

    try {
      await updateStatus(booking.id, {
        status: nextTransition.nextStatus,
        notes: notes.trim() || undefined,
        machine_id: machineId,
      });
      toast.success(t('Status updated'), {
        description: t('Booking advanced to {value1}.', {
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
        <Text className="mt-4 text-xl font-black text-slate-900">{t('Booking Not Found')}</Text>
        <Text className="mt-1 text-center text-sm font-medium text-slate-500">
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
    <View className="flex-1 bg-[#F8FAFC]" style={{ flex: 1, paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" />

      {/* Top app bar - completely transparent, floating controls */}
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
            {t('Booking Ticket')}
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
        contentContainerStyle={{ paddingBottom: 24 }}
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
        {/* Error notification bar */}
        {error ? (
          <TouchableOpacity
            onPress={clearError}
            className="mx-5 mt-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"
            style={shadows.card}
          >
            <View className="flex-row items-center">
              <Feather name="alert-circle" size={16} color="#BE123C" />
              <Text className="ml-2 flex-1 text-xs font-bold text-rose-800">
                {localizeSystemError(error)}
              </Text>
              <Text className="text-[10px] font-bold text-rose-500">{t('Dismiss')}</Text>
            </View>
          </TouchableOpacity>
        ) : null}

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
        {awaitingIntake && (
          <Button
            label={t('Receive laundry')}
            onPress={handleOpenReceive}
            loading={isMutating}
            className="mb-4"
          />
        )}
      </ScrollView>
      {showReceive && (
        <ReceiveLaundryModal booking={booking} onClose={() => setShowReceive(false)} />
      )}

      {/* Sticky bottom: Operational action bar for drop-offs ONLY */}
      {!isSelfService && (nextTransition || isUnassigned) ? (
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
            label={
              isUnassigned
                ? t('Claim Booking')
                : (machineBlockReason ?? nextTransition!.buttonLabel)
            }
            size="lg"
            loading={isMutating}
            disabled={
              (isUnassigned && operationClosed) ||
              (!isUnassigned && !operationClosed && !!machineBlockReason)
            }
            accessibilityState={{
              disabled:
                isMutating ||
                (isUnassigned && operationClosed) ||
                (!isUnassigned && !operationClosed && !!machineBlockReason),
            }}
            onPress={() => {
              if (isUnassigned) {
                handleClaim();
              } else if (ensureOperationOpen()) {
                handleOpenAdvanceModal();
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

      {/* Confirmation modal for advancing stage (drop-offs only) */}
      {!isSelfService && nextTransition && (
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
                label={nextTransition.buttonLabel}
                size="md"
                loading={isMutating}
                disabled={
                  operationClosed ||
                  !!machineBlockReason ||
                  (nextTransition.nextStatus === 'drying' &&
                    (!selectedDryerId ||
                      !availableDryers.some((dryer) => dryer.id === selectedDryerId)))
                }
                className="flex-1"
                onPress={handleConfirmAdvance}
              />
            </View>
          }
        >
          <Text className="text-xs font-medium text-slate-500 leading-5">
            {nextTransition.promptMessage}
          </Text>

          {/* Dryer Selection Picker when advancing to Drying */}
          {nextTransition.nextStatus === 'drying' && (
            <View className="mt-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-xs font-bold text-slate-700">
                  {t('Select Available Dryer Bay')}
                </Text>
                <Text className="text-[10px] font-bold text-slate-400">
                  {availableDryers.length} {t('available')}
                </Text>
              </View>

              {availableDryers.length === 0 ? (
                <View className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <View className="flex-row items-center">
                    <Feather name="alert-circle" size={14} color="#D97706" />
                    <Text className="ml-1.5 text-xs font-bold text-amber-800">
                      {t('All dryers currently in cycle')}
                    </Text>
                  </View>
                  <Text className="mt-1 text-[11px] text-amber-700 leading-4">
                    {t(
                      'All commercial dryers are currently running. Please wait for an active cycle to complete before transferring laundry.',
                    )}
                  </Text>
                </View>
              ) : (
                <View className="flex-row flex-wrap gap-2">
                  {availableDryers.map((dryer) => {
                    const isSelected = selectedDryerId === dryer.id;
                    return (
                      <TouchableOpacity
                        key={dryer.id}
                        onPress={() => setSelectedDryerId(dryer.id)}
                        activeOpacity={0.7}
                        className={`rounded-xl px-3 py-2 border flex-row items-center ${
                          isSelected ? 'bg-primary border-primary' : 'bg-white border-slate-200'
                        }`}
                      >
                        <Feather name="wind" size={12} color={isSelected ? '#FFFFFF' : '#64748B'} />
                        <Text
                          className={`ml-1.5 text-xs font-bold ${
                            isSelected ? 'text-white' : 'text-slate-700'
                          }`}
                        >
                          {dryer.code}{' '}
                          {dryer.stack_bay ? t('(Bay {value1})', { value1: dryer.stack_bay }) : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          <View className="mt-4">
            <Text className="mb-1.5 text-xs font-bold text-slate-700">
              {t('Operational Notes (Optional)')}
            </Text>
            <TextInput
              value={statusNotes}
              onChangeText={setStatusNotes}
              placeholder={t('e.g., Wash cycle complete, transferred to Bay D1')}
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              className="min-h-[70px] rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800"
            />
          </View>
        </BaseModal>
      )}
    </View>
  );
}
