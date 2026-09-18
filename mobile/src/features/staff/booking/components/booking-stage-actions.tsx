import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Button } from '@/components/ui/button';
import { Booking } from '@/types/booking';
import { STATUS_CONFIG } from '@/features/shared/booking';
import { NEXT_TRANSITIONS } from '../constants/booking-detail';

interface BookingStageActionsProps {
  booking: Booking;
  isMutating: boolean;
  onClaim: () => void;
  onAdvanceStatus: (notes: string) => Promise<void> | void;
  onCallCustomer: () => void;
}

export const BookingStageActions = React.memo(function BookingStageActions({
  booking,
  isMutating,
  onClaim,
  onAdvanceStatus,
  onCallCustomer,
}: BookingStageActionsProps) {
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusNotes, setStatusNotes] = useState('');

  const nextTransition = NEXT_TRANSITIONS[booking.status];
  const isUnassigned =
    booking.status === 'pending' &&
    !booking.assigned_staff_id &&
    booking.service_mode === 'drop_off';

  const handleConfirmAdvance = async () => {
    await onAdvanceStatus(statusNotes);
    setStatusNotes('');
    setShowStatusModal(false);
  };

  return (
    <>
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
                  <Text className="text-sm font-black text-slate-900">Customer Managed (DIY)</Text>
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
                onPress={onCallCustomer}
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
              onPress={onClaim}
              leftIcon={<Feather name="check" size={16} color="#FFFFFF" />}
            />
          </View>
        ) : nextTransition ? (
          <View className="rounded-[24px] bg-slate-900 p-4" style={shadows.card}>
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

      {/* Advance status confirmation modal */}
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
          <View className="w-full max-w-md rounded-[28px] bg-white p-6" style={shadows.modal}>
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
                onPress={handleConfirmAdvance}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
});
