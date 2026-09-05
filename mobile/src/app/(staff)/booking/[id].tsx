import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';
import { useStaffBookingStore } from '@/store/use-staff-booking-store';
import { Booking, BookingStatus, BookingStatusHistory } from '@/types/booking';

const STATUS_CONFIG: Record<
  BookingStatus,
  {
    label: string;
    description: string;
    color: string;
    background: string;
    borderColor: string;
    icon: keyof typeof Feather.glyphMap;
    step: number;
  }
> = {
  pending: {
    label: 'Pending Intake',
    description: 'Awaiting intake confirmation or staff claim',
    color: '#B45309',
    background: '#FEF3C7',
    borderColor: '#FDE68A',
    icon: 'inbox',
    step: 1,
  },
  assigned: {
    label: 'Staff Claimed',
    description: 'Assigned to staff, queued for washing bay',
    color: '#0369A1',
    background: '#E0F2FE',
    borderColor: '#BAE6FD',
    icon: 'user-check',
    step: 2,
  },
  in_progress: {
    label: 'In Progress',
    description: 'Wash, dry or fold cycle running in bay',
    color: '#0284C7',
    background: '#E0F2FE',
    borderColor: '#7DD3FC',
    icon: 'refresh-cw',
    step: 3,
  },
  ready_for_pickup: {
    label: 'Ready for Pickup',
    description: 'Cleaned, folded & packaged at the pickup shelf',
    color: '#7C3AED',
    background: '#EDE9FE',
    borderColor: '#DDD6FE',
    icon: 'package',
    step: 4,
  },
  completed: {
    label: 'Completed',
    description: 'Picked up by customer and payment settled',
    color: '#047857',
    background: '#D1FAE5',
    borderColor: '#A7F3D0',
    icon: 'check-circle',
    step: 5,
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Booking cancelled or voided by customer/staff',
    color: '#BE123C',
    background: '#FFE4E6',
    borderColor: '#FECDD3',
    icon: 'x-circle',
    step: 0,
  },
};

const STEPS = [
  { step: 1, key: 'pending', label: 'Intake' },
  { step: 2, key: 'assigned', label: 'Claimed' },
  { step: 3, key: 'in_progress', label: 'In Wash' },
  { step: 4, key: 'ready_for_pickup', label: 'Ready' },
  { step: 5, key: 'completed', label: 'Done' },
];

const NEXT_TRANSITIONS: Partial<
  Record<
    BookingStatus,
    {
      nextStatus: BookingStatus;
      actionTitle: string;
      buttonLabel: string;
      promptMessage: string;
      icon: keyof typeof Feather.glyphMap;
    }
  >
> = {
  pending: {
    nextStatus: 'assigned',
    actionTitle: 'Accept & Queue for Wash',
    buttonLabel: 'Accept & Assign',
    promptMessage: 'Booking intake received. Confirm and prepare ticket for machine assignment.',
    icon: 'check-circle',
  },
  assigned: {
    nextStatus: 'in_progress',
    actionTitle: 'Start Washing & Drying',
    buttonLabel: 'Start Washing Cycle',
    promptMessage: 'Loads are loaded into the bay. Starting active cycle.',
    icon: 'play',
  },
  in_progress: {
    nextStatus: 'ready_for_pickup',
    actionTitle: 'Mark Ready for Pickup',
    buttonLabel: 'Mark Ready for Pickup',
    promptMessage: 'Wash and fold completed. Packaged and stored on shelf.',
    icon: 'package',
  },
  ready_for_pickup: {
    nextStatus: 'completed',
    actionTitle: 'Complete & Handover',
    buttonLabel: 'Complete Handover',
    promptMessage: 'Customer has collected items and verified contents.',
    icon: 'check',
  },
};

function formatFullDate(value: string | null | undefined): string {
  if (!value) return 'Not recorded';
  try {
    const d = new Date(value);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return String(value);
  }
}

function formatRelativeTime(value: string | null | undefined): string {
  if (!value) return '';
  try {
    const d = new Date(value);
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

function getActionLabel(action: string): string {
  switch (action) {
    case 'created':
      return 'Booking Received';
    case 'staff_created':
      return 'Walk-in Created by Staff';
    case 'staff_claimed':
      return 'Claimed by Staff';
    case 'admin_assignment':
      return 'Assigned by Manager';
    case 'status_updated':
      return 'Status Advanced';
    default:
      return action.replace(/_/g, ' ');
  }
}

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

  const [statusNotes, setStatusNotes] = useState('');
  const [showStatusModal, setShowStatusModal] = useState(false);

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

  const handleCallCustomer = () => {
    if (booking?.customer_phone) {
      Linking.openURL(`tel:${booking.customer_phone}`).catch(() => {
        toast.info('Unable to open phone app', {
          description: `Please call ${booking.customer_phone} manually.`,
        });
      });
    }
  };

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

  const handleAdvanceStatus = async () => {
    if (!booking) return;
    const transition = NEXT_TRANSITIONS[booking.status];
    if (!transition) return;

    try {
      await updateStatus(booking.id, {
        status: transition.nextStatus,
        notes: statusNotes.trim() || undefined,
      });
      setStatusNotes('');
      setShowStatusModal(false);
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
  const currentStep = currentStatusConfig.step;
  const nextTransition = NEXT_TRANSITIONS[booking.status];
  const isUnassigned =
    booking.status === 'pending' &&
    !booking.assigned_staff_id &&
    booking.service_mode === 'drop_off';

  const histories: BookingStatusHistory[] = booking.status_history ?? [];

  return (
    <SafeAreaView className="flex-1 bg-[#F4F6F9]" edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* 1. TOP APP BAR */}
      <View className="flex-row items-center justify-between border-b border-slate-200/70 bg-white px-5 py-3.5 shadow-2xs">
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
          onPress={handleRefresh}
          activeOpacity={0.7}
          className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100"
        >
          <Feather name="refresh-cw" size={18} color="#0F172A" />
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
        {/* Error Notification Bar */}
        {error ? (
          <TouchableOpacity
            onPress={clearError}
            className="mx-5 mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 shadow-sm"
          >
            <View className="flex-row items-center">
              <Feather name="alert-circle" size={16} color="#BE123C" />
              <Text className="ml-2 flex-1 text-xs font-bold text-rose-800">{error}</Text>
              <Text className="text-[10px] font-bold text-rose-500">Dismiss</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* 2. HERO STATUS CARD */}
        <View className="mx-5 mt-4 overflow-hidden rounded-[26px] bg-white p-5 border border-slate-100 shadow-sm">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <View
                className="self-start rounded-full px-3 py-1 mb-2.5 border"
                style={{
                  backgroundColor: currentStatusConfig.background,
                  borderColor: currentStatusConfig.borderColor,
                }}
              >
                <View className="flex-row items-center">
                  <Feather
                    name={currentStatusConfig.icon}
                    size={12}
                    color={currentStatusConfig.color}
                  />
                  <Text
                    className="ml-1.5 text-xs font-black uppercase tracking-wider"
                    style={{ color: currentStatusConfig.color }}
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

          {/* Machine & Staff Pill Strip */}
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

        {/* 3. VISUAL STATUS PROGRESSION STEPPER */}
        <View className="mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100 shadow-sm">
          <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400">
            {booking.service_mode === 'self_service'
              ? 'Self-Service Tracking'
              : 'Lifecycle Progression'}
          </Text>
          <Text className="mt-1 text-base font-black text-slate-900">Laundry Stage Tracking</Text>

          <View className="mt-5 flex-row items-center justify-between">
            {(booking.service_mode === 'self_service'
              ? [
                  { step: 1, key: 'pending', label: 'Booked' },
                  { step: 3, key: 'in_progress', label: 'In Wash' },
                  { step: 5, key: 'completed', label: 'Done' },
                ]
              : STEPS
            ).map((stepItem, index, array) => {
              const isPast = currentStep > stepItem.step;
              const isCurrent = currentStep === stepItem.step;

              return (
                <React.Fragment key={stepItem.key}>
                  <View className="items-center">
                    <View
                      className={`h-9 w-9 items-center justify-center rounded-full border-2 ${
                        isPast
                          ? 'bg-emerald-500 border-emerald-500'
                          : isCurrent
                            ? 'bg-primary border-primary shadow-sm shadow-primary/30'
                            : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {isPast ? (
                        <Feather name="check" size={16} color="#FFFFFF" />
                      ) : (
                        <Text
                          className={`text-xs font-black ${
                            isCurrent ? 'text-white' : 'text-slate-400'
                          }`}
                        >
                          {stepItem.step}
                        </Text>
                      )}
                    </View>
                    <Text
                      className={`mt-1.5 text-[10px] font-bold ${
                        isCurrent
                          ? 'text-primary font-black'
                          : isPast
                            ? 'text-slate-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {stepItem.label}
                    </Text>
                  </View>

                  {index < array.length - 1 && (
                    <View
                      className={`h-0.5 flex-1 mx-1.5 -mt-4 ${
                        currentStep > stepItem.step ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </View>
        </View>

        {/* 4. ACTIONS BAR */}
        <View className="mx-5 mt-4">
          {booking.service_mode === 'self_service' ? (
            <View className="rounded-[24px] bg-[#F5F3FF] p-4 border border-[#DDD6FE]">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-purple-100">
                    <Feather name="activity" size={17} color="#7C3AED" />
                  </View>
                  <View className="ml-2.5">
                    <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-purple-700">
                      Self-Service Session
                    </Text>
                    <Text className="text-sm font-black text-slate-900">
                      Customer Managed (DIY)
                    </Text>
                  </View>
                </View>
                <View className="rounded-full bg-purple-200/70 px-2.5 py-1">
                  <Text className="text-[10px] font-black text-purple-800">Monitoring Only</Text>
                </View>
              </View>

              <Text className="text-xs font-medium text-slate-600 leading-4 mt-1">
                The customer loads and controls their own wash/dry cycles at the machine bay. Staff
                action buttons are disabled to prevent interfering with active customer operations.
              </Text>

              {booking.customer_phone ? (
                <TouchableOpacity
                  onPress={handleCallCustomer}
                  activeOpacity={0.8}
                  className="mt-3 flex-row items-center justify-center rounded-xl bg-white py-2.5 px-4 border border-purple-200"
                >
                  <Feather name="phone" size={14} color="#7C3AED" />
                  <Text className="ml-2 text-xs font-black text-purple-900">
                    Call Customer ({booking.customer_name})
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : isUnassigned ? (
            <View className="rounded-[24px] bg-[#E0F2FE] p-4 border border-[#BAE6FD]">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center">
                  <Feather name="inbox" size={18} color="#0369A1" />
                  <Text className="ml-2 text-sm font-black text-[#0369A1]">
                    Booking Needs Staff Intake
                  </Text>
                </View>
              </View>
              <Text className="text-xs font-semibold text-[#0369A1]/90 mb-3">
                Claim this drop-off ticket to assign it to your station and proceed with washing.
              </Text>
              <Button
                label="Claim booking now"
                size="md"
                loading={isMutating}
                onPress={handleClaim}
                leftIcon={<Feather name="check" size={16} color="#FFFFFF" />}
              />
            </View>
          ) : nextTransition ? (
            <View className="rounded-[24px] bg-slate-900 p-4 shadow-md shadow-slate-900/10">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-xs font-black uppercase tracking-[1.5px] text-sky-400">
                  Ready for Next Stage
                </Text>
                <Feather name="arrow-right-circle" size={16} color="#38BDF8" />
              </View>
              <Text className="text-base font-black text-white">{nextTransition.actionTitle}</Text>
              <Text className="mt-0.5 text-xs text-slate-300 mb-3.5 leading-4">
                {nextTransition.promptMessage}
              </Text>

              <View className="flex-row gap-2">
                <Button
                  label={nextTransition.buttonLabel}
                  size="md"
                  loading={isMutating}
                  onPress={() => setShowStatusModal(true)}
                  className="flex-1 bg-primary"
                  leftIcon={<Feather name={nextTransition.icon} size={16} color="#FFFFFF" />}
                />
              </View>
            </View>
          ) : booking.status === 'cancelled' ? (
            <View className="rounded-[22px] bg-rose-50 p-4 border border-rose-200">
              <View className="flex-row items-center">
                <Feather name="x-circle" size={18} color="#BE123C" />
                <Text className="ml-2 text-sm font-extrabold text-rose-900">Booking Cancelled</Text>
              </View>
              <Text className="mt-1 text-xs font-semibold text-rose-700">
                This laundry ticket was cancelled and is no longer active.
              </Text>
            </View>
          ) : (
            <View className="rounded-[22px] bg-emerald-50 p-4 border border-emerald-200">
              <View className="flex-row items-center">
                <Feather name="check-circle" size={18} color="#047857" />
                <Text className="ml-2 text-sm font-extrabold text-emerald-900">
                  Finalized Booking
                </Text>
              </View>
              <Text className="mt-1 text-xs font-semibold text-emerald-700">
                This laundry ticket has been completed and handed over to the customer.
              </Text>
            </View>
          )}
        </View>

        {/* 5. STATUS HISTORY & AUDIT TRAIL */}
        <View className="mx-5 mt-5 rounded-[26px] bg-white p-5 border border-slate-100 shadow-sm">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400">
                Audit Trail
              </Text>
              <Text className="mt-0.5 text-lg font-black text-slate-900">
                Status History ({histories.length})
              </Text>
            </View>
            <View className="h-8 w-8 items-center justify-center rounded-full bg-slate-50">
              <Feather name="clock" size={16} color="#64748B" />
            </View>
          </View>

          {histories.length > 0 ? (
            <View className="mt-1">
              {histories.map((entry, idx) => {
                const statusMeta = STATUS_CONFIG[entry.new_status] ?? STATUS_CONFIG.pending;
                const previousStatus =
                  entry.action === 'status_updated' && entry.previous_status === entry.new_status
                    ? histories[idx + 1]?.new_status || entry.previous_status
                    : entry.previous_status;

                return (
                  <View key={entry.id || idx} className="flex-row">
                    {/* Left Node & Connector Line */}
                    <View className="items-center mr-3.5">
                      <View
                        className="h-7 w-7 items-center justify-center rounded-full border"
                        style={{
                          backgroundColor: statusMeta.background,
                          borderColor: statusMeta.borderColor,
                        }}
                      >
                        <Feather name={statusMeta.icon} size={13} color={statusMeta.color} />
                      </View>
                      {idx < histories.length - 1 && (
                        <View className="w-0.5 flex-1 bg-slate-200 my-1" />
                      )}
                    </View>

                    {/* Right Content */}
                    <View className="flex-1 pb-5">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-sm font-black text-slate-900">
                          {getActionLabel(entry.action)}
                        </Text>
                        <Text className="text-[11px] font-semibold text-slate-400">
                          {formatRelativeTime(entry.created_at)}
                        </Text>
                      </View>

                      {/* Transition Pill */}
                      <View className="mt-1 flex-row items-center gap-1.5 flex-wrap">
                        {previousStatus ? (
                          <>
                            <View className="rounded-md bg-slate-100 px-2 py-0.5">
                              <Text className="text-[10px] font-bold text-slate-600">
                                {STATUS_CONFIG[previousStatus]?.label || previousStatus}
                              </Text>
                            </View>
                            <Feather name="arrow-right" size={10} color="#94A3B8" />
                          </>
                        ) : null}
                        <View
                          className="rounded-md px-2 py-0.5"
                          style={{ backgroundColor: statusMeta.background }}
                        >
                          <Text
                            className="text-[10px] font-black"
                            style={{ color: statusMeta.color }}
                          >
                            {statusMeta.label}
                          </Text>
                        </View>
                      </View>

                      {/* Actor & Timestamp */}
                      <View className="mt-1.5 flex-row items-center">
                        <Feather name="user" size={11} color="#94A3B8" />
                        <Text className="ml-1 text-[11px] font-medium text-slate-500">
                          {entry.actor?.name ? `By ${entry.actor.name}` : 'By System / Counter'}
                        </Text>
                        <Text className="mx-1 text-slate-300">•</Text>
                        <Text className="text-[11px] font-medium text-slate-400">
                          {formatFullDate(entry.created_at)}
                        </Text>
                      </View>

                      {/* Attached Notes */}
                      {entry.notes ? (
                        <View className="mt-2 rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                          <Text className="text-xs italic text-slate-600">“{entry.notes}”</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View className="items-center rounded-2xl bg-slate-50 p-6 border border-dashed border-slate-200">
              <Feather name="calendar" size={24} color="#94A3B8" />
              <Text className="mt-2 text-xs font-bold text-slate-600">
                Created at {formatFullDate(booking.created_at)}
              </Text>
              <Text className="mt-0.5 text-center text-[11px] text-slate-400">
                Subsequent status updates and staff handovers will appear in this timeline.
              </Text>
            </View>
          )}
        </View>

        {/* 6. CUSTOMER & CONTACT INFORMATION */}
        <View className="mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100 shadow-sm">
          <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400">
            Customer Profile
          </Text>
          <View className="mt-3 flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 pr-2">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
                <Feather name="user" size={20} color="#01B5E5" />
              </View>
              <View className="ml-3">
                <Text className="text-base font-black text-slate-900">{booking.customer_name}</Text>
                <Text className="text-xs font-semibold text-slate-400">
                  {booking.customer_phone || 'No phone number provided'}
                </Text>
              </View>
            </View>

            {booking.customer_phone ? (
              <TouchableOpacity
                onPress={handleCallCustomer}
                activeOpacity={0.8}
                className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200"
              >
                <Feather name="phone" size={17} color="#059669" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* 7. BOOKING SPECIFICATIONS & FINANCIALS */}
        <View className="mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100 shadow-sm">
          <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400">
            Booking Specifications
          </Text>

          <View className="mt-3 gap-3">
            <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
              <Text className="text-xs font-semibold text-slate-500">Service Mode</Text>
              <Text className="text-xs font-bold text-slate-900">{booking.service_mode_label}</Text>
            </View>

            <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
              <Text className="text-xs font-semibold text-slate-500">Service Type</Text>
              <Text className="text-xs font-bold text-slate-900">{booking.service_type_label}</Text>
            </View>

            <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
              <Text className="text-xs font-semibold text-slate-500">Weight & Loads</Text>
              <Text className="text-xs font-bold text-slate-900">
                {booking.weight_kg} kg ({booking.loads_count} load
                {booking.loads_count === 1 ? '' : 's'})
              </Text>
            </View>

            <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
              <Text className="text-xs font-semibold text-slate-500">Dropped Off At</Text>
              <Text className="text-xs font-bold text-slate-900">
                {formatFullDate(booking.dropped_off_at || booking.created_at)}
              </Text>
            </View>

            <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
              <Text className="text-xs font-semibold text-slate-500">Estimated Pickup</Text>
              <Text className="text-xs font-bold text-primary">
                {formatFullDate(booking.estimated_pickup_at)}
              </Text>
            </View>

            <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5">
              <Text className="text-xs font-semibold text-slate-500">Payment Status</Text>
              <View
                className={`rounded-full px-2.5 py-0.5 ${
                  booking.payment_status === 'paid' ? 'bg-emerald-100' : 'bg-amber-100'
                }`}
              >
                <Text
                  className={`text-[10px] font-black uppercase tracking-wider ${
                    booking.payment_status === 'paid' ? 'text-emerald-800' : 'text-amber-800'
                  }`}
                >
                  {booking.payment_status} ({booking.payment_method})
                </Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between pt-1">
              <Text className="text-sm font-black text-slate-900">Total Amount</Text>
              <Text className="text-lg font-black text-slate-900">
                ₱{Number(booking.total_amount || 0).toFixed(2)}
              </Text>
            </View>
          </View>

          {booking.special_notes ? (
            <View className="mt-4 rounded-2xl bg-amber-50 p-3.5 border border-amber-200">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Special Instructions
              </Text>
              <Text className="mt-1 text-xs font-medium text-amber-900 leading-4">
                {booking.special_notes}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* MODAL: ADVANCE STATUS CONFIRMATION & NOTES */}
      <Modal
        visible={showStatusModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowStatusModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-black/60 items-center justify-center p-5"
        >
          <View className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-black text-slate-900">Advance Stage</Text>
              <TouchableOpacity
                onPress={() => setShowStatusModal(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
              >
                <Feather name="x" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <Text className="text-xs font-medium text-slate-500 leading-5">
              Confirm moving booking{' '}
              <Text className="font-bold text-slate-900">{booking.booking_code}</Text> to{' '}
              <Text className="font-bold text-primary">
                {nextTransition?.nextStatus ? STATUS_CONFIG[nextTransition.nextStatus]?.label : ''}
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
                onPress={handleAdvanceStatus}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
