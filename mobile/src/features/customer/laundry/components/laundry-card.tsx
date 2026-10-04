import {
  formatBookingTotal,
  formatQueuePriority,
  formatMeasuredLoads,
} from '@/features/shared/booking/utils/intake-display';
import { getServiceTypeLabel, getServiceModeLabel } from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Button } from '@/components/ui/button';
import { Booking } from '@/types/booking';
import { machineQueueLabel } from '@/features/shared/booking/utils/machines';
import {
  getSelfServiceTransition,
  isWaitingForMachine,
  statusCopy,
} from '@/features/shared/booking';
import { useFormatDate } from '@/hooks/use-format-date';
import { getCustomerBookingStatusLabel } from '../utils/booking-labels';
import { useOperationStore } from '@/store/use-operation-store';

export interface BookingCardProps {
  booking: Booking;
  onPress: (booking: Booking) => void;
  onAdvance?: (booking: Booking) => void;
  onCancel?: (booking: Booking) => void;
  onMessage?: (booking: Booking) => void;
  busy?: boolean;
}

export const BookingCard = React.memo(function BookingCard({
  booking,
  onPress,
  onAdvance,
  onCancel,
  onMessage,
  busy,
}: BookingCardProps) {
  const { t } = useTranslation();
  const priorityLabel = formatQueuePriority(booking);
  const { formatPickup } = useFormatDate();
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
  const actionsDisabled = operationClosed || !!busy;

  const status = statusCopy[booking.status] ?? {
    color: '#64748B',
    background: '#F1F5F9',
  };

  const isSelfService = booking.service_mode === 'self_service';
  const isCompleted = booking.status === 'completed';
  const isCancelled = booking.status === 'cancelled';
  const isPending = booking.status === 'pending';

  // Self-service action computation
  const transition = getSelfServiceTransition(booking);
  const actionStatus = transition?.nextStatus;
  const actionLabel = transition?.buttonLabel;

  return (
    <View className="mb-3 rounded-[24px] border border-slate-100 bg-white p-4" style={shadows.card}>
      {/* Top Header: Avatar Icon, Booking Code + Service Type, Arrow */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary/10">
            <Feather
              name={isCompleted ? 'check-circle' : 'clipboard'}
              size={18}
              color={isCompleted ? '#10B981' : '#01B5E5'}
            />
          </View>
          <View className="ml-3">
            <Text className="text-[10px] font-black uppercase tracking-[1.4px] text-slate-400">
              {booking.booking_code}
            </Text>
            <Text className="mt-0.5 text-[17px] font-black text-slate-900" numberOfLines={1}>
              {getServiceTypeLabel(booking.service_type, booking.service_type_label)}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          {onMessage ? (
            <TouchableOpacity
              onPress={() => onMessage(booking)}
              activeOpacity={0.7}
              accessibilityLabel={t('Message store')}
              className="h-9 w-9 items-center justify-center rounded-full bg-primary/10"
            >
              <Feather name="message-circle" size={16} color="#01B5E5" />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={() => onPress(booking)}
            activeOpacity={0.7}
            className="h-9 w-9 items-center justify-center rounded-full bg-slate-50"
          >
            <Feather name="arrow-up-right" size={16} color="#334155" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Meta Row: Service Mode + Status Pill */}
      {priorityLabel ? (
        <View className="mt-3 self-start flex-row items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1">
          <Feather name="award" size={12} color="#0284C7" />
          <Text className="text-[10px] font-bold text-sky-700">{priorityLabel}</Text>
        </View>
      ) : null}

      <View className="mt-4 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Feather name={isSelfService ? 'user' : 'package'} size={13} color="#0284C7" />
          <Text className="ml-1.5 text-xs font-bold text-slate-600">
            {getServiceModeLabel(booking.service_mode, booking.service_mode_label) ||
              (isSelfService ? t('Self-Service') : t('Drop-off'))}
          </Text>
        </View>
        <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: status.background }}>
          <Text className="text-[10px] font-extrabold" style={{ color: status.color }}>
            {getCustomerBookingStatusLabel(booking)}
          </Text>
        </View>
      </View>

      {/* Machine / Bay Strip */}
      <View className="mt-3 flex-row items-center rounded-xl border border-slate-100 bg-white px-3 py-2">
        <Feather
          name="disc"
          size={13}
          color={
            booking.assigned_washer || booking.assigned_dryer || booking.assigned_machine
              ? '#01B5E5'
              : '#94A3B8'
          }
        />
        <Text className="ml-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
          {booking.assigned_washer && booking.assigned_dryer
            ? t('Bays')
            : isSelfService
              ? t('Bay')
              : t('Machine')}
        </Text>
        <View className="ml-2 flex-1 flex-row flex-wrap items-center gap-1.5">
          {booking.assigned_washer ? (
            <View className="flex-row items-center rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5">
              <Feather name="droplet" size={10} color="#0284C7" />
              <Text className="ml-1 text-[11px] font-black text-sky-700">
                {booking.assigned_washer.code}
              </Text>
            </View>
          ) : null}
          {booking.assigned_dryer ? (
            <View className="flex-row items-center rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5">
              <Feather name="wind" size={10} color="#D97706" />
              <Text className="ml-1 text-[11px] font-black text-amber-700">
                {booking.assigned_dryer.code}
              </Text>
            </View>
          ) : null}
          {machineQueueLabel(booking) ? (
            <Text className="text-[10px] font-bold text-amber-700">
              {machineQueueLabel(booking)}
            </Text>
          ) : null}
          {!booking.assigned_washer && !booking.assigned_dryer && !machineQueueLabel(booking) && (
            <Text className="text-xs font-black text-slate-700" numberOfLines={1}>
              {booking.assigned_machine?.code
                ? booking.assigned_machine.code
                : isSelfService
                  ? t('Select at counter')
                  : t('Not assigned')}
            </Text>
          )}
        </View>
      </View>

      {/* 3-Col Bento: Service, Load, Total */}
      <View className="mt-4 flex-row rounded-2xl bg-slate-50 px-3 py-3">
        <View className="flex-1">
          <Text className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            {t('Service')}
          </Text>
          <Text className="mt-1 text-xs font-extrabold text-slate-700" numberOfLines={1}>
            {getServiceTypeLabel(booking.service_type, booking.service_type_label)}
          </Text>
        </View>
        <View className="w-px bg-slate-200" />
        <View className="flex-1 pl-3">
          <Text className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            {t('Load')}
          </Text>
          <Text className="mt-1 text-xs font-extrabold text-slate-700">
            {formatMeasuredLoads(booking)}
          </Text>
        </View>
        <View className="w-px bg-slate-200" />
        <View className="flex-1 pl-3">
          <Text className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            {t('Total')}
          </Text>
          <Text className="mt-1 text-xs font-extrabold text-slate-900">
            {formatBookingTotal(booking)}
          </Text>
        </View>
      </View>

      {/* Timestamp Row */}
      <View className="mt-3 flex-row items-center">
        <Feather
          name={isCompleted ? 'check-circle' : 'clock'}
          size={14}
          color={isCompleted ? '#10B981' : '#94A3B8'}
        />
        <Text className="ml-1.5 flex-1 text-xs font-semibold text-slate-500">
          {isCompleted
            ? t('{value1} {value2}', {
                value1: isSelfService ? t('Finished') : t('Completed'),
                value2: formatPickup(booking.completed_at, ''),
              })
            : t('{value1} {value2}', {
                value1: isSelfService ? t('Estimated finish') : t('Pickup'),
                value2: formatPickup(
                  booking.estimated_pickup_at,
                  booking.intake_status === 'awaiting_intake'
                    ? t('Pending after weighing')
                    : isSelfService
                      ? t('Not estimated yet')
                      : t('No pickup time set'),
                ),
              })}
        </Text>
      </View>

      {/* Bottom Action Footer */}
      <View className="mt-3 flex-row items-center gap-2">
        {isSelfService ? (
          /* ── Self-service: left action button + right Details button ── */
          <>
            {actionStatus && actionLabel ? (
              <Button
                label={actionLabel}
                size="md"
                loading={busy}
                disabled={actionsDisabled}
                accessibilityState={{ disabled: actionsDisabled }}
                onPress={() => (onAdvance ? onAdvance(booking) : onPress(booking))}
                className="min-w-0 flex-1 rounded-xl"
              />
            ) : isCancelled ? (
              <View className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-rose-200/60 bg-rose-50 px-3">
                <Feather name="x-circle" size={13} color="#BE123C" />
                <Text className="ml-1.5 text-xs font-extrabold text-rose-700">
                  {t('Cancelled')}
                </Text>
              </View>
            ) : isCompleted ? (
              <View className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-emerald-200/60 bg-emerald-50 px-3">
                <Feather name="check-circle" size={13} color="#047857" />
                <Text className="ml-1.5 text-xs font-extrabold text-emerald-700">
                  {getCustomerBookingStatusLabel(booking)}
                </Text>
              </View>
            ) : isPending && onCancel ? (
              <TouchableOpacity
                disabled={actionsDisabled}
                accessibilityState={{ disabled: actionsDisabled }}
                onPress={(e) => {
                  e.stopPropagation();
                  onCancel(booking);
                }}
                activeOpacity={0.8}
                className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-rose-200/80 bg-rose-50 px-3"
                style={actionsDisabled ? { opacity: 0.5 } : undefined}
              >
                <Feather name="x-circle" size={13} color="#BE123C" />
                <Text className="ml-1.5 text-xs font-black text-rose-700">{t('Cancel')}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => onPress(booking)}
                activeOpacity={0.8}
                className="h-11 flex-1 items-center justify-center rounded-xl bg-slate-100 px-3"
              >
                <Text className="text-center text-xs font-bold text-slate-600">
                  {isWaitingForMachine(booking)
                    ? t('Waiting for machine')
                    : t('Machine unavailable')}
                </Text>
              </TouchableOpacity>
            )}

            {/* Details button */}
            <TouchableOpacity
              onPress={() => onPress(booking)}
              activeOpacity={0.8}
              className="h-11 items-center justify-center rounded-xl border border-slate-200 bg-white"
              style={{ width: 84, minWidth: 84, flexShrink: 0 }}
            >
              <Text className="text-xs font-black text-slate-700">{t('Details')}</Text>
            </TouchableOpacity>
          </>
        ) : (
          /* ── Drop-off: single full-width Details button ── */
          <TouchableOpacity
            onPress={() => onPress(booking)}
            activeOpacity={0.8}
            className="h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white"
          >
            <Text className="text-xs font-black text-slate-700">{t('Details')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});
