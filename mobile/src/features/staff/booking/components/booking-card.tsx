import { useOperationGuard } from '@/hooks/use-operation-guard';
import { useOperationStore } from '@/store/use-operation-store';
import {
  formatBookingTotal,
  formatMeasuredLoads,
} from '@/features/shared/booking/utils/intake-display';
import {
  getServiceModeLabel,
  getBookingStatusLabel,
  getServiceTypeLabel,
} from '@/localization/labels';
import { useTranslation } from '@/localization';
import React, { useState } from 'react';
import { ReceiveLaundryModal } from './receive-laundry-modal';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Button } from '@/components/ui/button';
import { Booking } from '@/types/booking';
import {
  getMachineStartBlockReason,
  getPendingMachineTypes,
  machineQueueLabel,
} from '@/features/shared/booking/utils/machines';
import { getNextBookingTransition, nextStatus, statusCopy } from '@/features/shared/booking';
import { useFormatDate } from '@/hooks/use-format-date';

export interface BookingCardProps {
  booking: Booking;
  onPress: (booking: Booking) => void;
  onClaim: (booking: Booking) => void;
  onAdvance: (booking: Booking) => void;
  busy: boolean;
}

export const BookingCard = React.memo(function BookingCard({
  booking,
  onPress,
  onClaim,
  onAdvance,
  busy,
}: BookingCardProps) {
  const { t } = useTranslation();
  const loyaltyPoints = booking.customer_loyalty_points ?? 0;
  const medalColor =
    loyaltyPoints >= 60
      ? '#D97706'
      : loyaltyPoints >= 30
        ? '#64748B'
        : loyaltyPoints >= 10
          ? '#C2783C'
          : '#94A3B8';
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
  const ensureOperationOpen = useOperationGuard();
  const [showReceive, setShowReceive] = useState(false);
  const awaitingIntake =
    booking.intake_status === 'awaiting_intake' && booking.status === 'pending';
  const { formatPickup } = useFormatDate();
  const status = statusCopy[booking.status] ?? {
    color: '#64748B',
    background: '#F1F5F9',
  };
  const transition = getNextBookingTransition(booking);
  const actionStatus = transition?.nextStatus ?? nextStatus[booking.status];
  const machineBlockReason = getMachineStartBlockReason(booking, actionStatus);
  const actionLabel = transition
    ? transition.buttonLabel
    : booking.status === 'ready_for_pickup'
      ? t('Complete')
      : t('Advance');
  const isCompleted = booking.status === 'completed';
  const isCancelled = booking.status === 'cancelled';
  const pendingMachineTypes = getPendingMachineTypes(booking);

  return (
    <View className="mb-3 rounded-[24px] border border-slate-100 bg-white p-4" style={shadows.card}>
      <View className="flex-row items-center justify-between">
        <View className="min-w-0 flex-1 flex-row items-center pr-3">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary/10">
            <Feather
              name={isCompleted ? 'check-circle' : 'clipboard'}
              size={18}
              color={isCompleted ? '#10B981' : '#01B5E5'}
            />
          </View>
          <View className="ml-3 min-w-0 flex-1">
            <Text className="text-[10px] font-black uppercase tracking-[1.4px] text-slate-400">
              {booking.booking_code}
            </Text>
            <Text className="mt-0.5 text-[17px] font-black text-slate-900" numberOfLines={1}>
              {booking.customer_name}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-3">
          <View accessible accessibilityLabel={`${t('Loyalty points')}: ${loyaltyPoints}`}>
            <Feather name="award" size={24} color={medalColor} />
          </View>
          <TouchableOpacity
            onPress={() => onPress(booking)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('Details')}
            className="h-9 w-9 items-center justify-center rounded-full bg-slate-50"
          >
            <Feather name="arrow-up-right" size={16} color="#334155" />
          </TouchableOpacity>
        </View>
      </View>

      <View className="mt-4 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Feather
            name={booking.service_mode === 'self_service' ? 'user' : 'truck'}
            size={13}
            color="#0284C7"
          />
          <Text className="ml-1.5 text-xs font-bold text-slate-600">
            {getServiceModeLabel(booking.service_mode, booking.service_mode_label) || t('Drop-off')}
          </Text>
        </View>
        <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: status.background }}>
          <Text className="text-[10px] font-extrabold" style={{ color: status.color }}>
            {booking.intake_status === 'awaiting_intake' && booking.status === 'pending'
              ? t('Awaiting weighing')
              : getBookingStatusLabel(booking.status, booking.status_label)}
          </Text>
        </View>
      </View>

      <View className="mt-3 flex-row items-center rounded-xl border border-slate-100 bg-white px-3 py-2">
        <View className="shrink-0 flex-row items-center">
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
            {booking.assigned_washer && booking.assigned_dryer ? t('Units') : t('Machine')}
          </Text>
        </View>
        <View className="ml-2 min-w-0 flex-1 flex-row items-center gap-1.5">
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
          {pendingMachineTypes.map((type) => (
            <View
              key={type}
              className="min-w-0 shrink flex-row items-center rounded-md border border-dashed border-amber-300 bg-amber-50 px-1.5 py-0.5"
            >
              <Feather name={type === 'washer' ? 'droplet' : 'wind'} size={10} color="#D97706" />
              <Text
                className="ml-1 shrink text-[10px] font-bold text-amber-700"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {type === 'washer' ? t('Washer pending') : t('Dryer pending')}
              </Text>
            </View>
          ))}
          {!booking.assigned_washer && !booking.assigned_dryer && !machineQueueLabel(booking) ? (
            <Text className="text-xs font-black text-slate-700">
              {booking.assigned_machine?.code || t('Not assigned')}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="mt-4 flex-row rounded-2xl bg-slate-50 px-3 py-3">
        <View className="flex-1 pr-3">
          <Text className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            {t('Service')}
          </Text>
          <Text className="mt-1 text-xs font-extrabold text-slate-700" numberOfLines={2}>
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

      <View className="mt-3 flex-row items-center">
        <Feather
          name={isCompleted ? 'check-circle' : 'clock'}
          size={14}
          color={isCompleted ? '#10B981' : '#94A3B8'}
        />
        <Text className="ml-1.5 flex-1 text-xs font-semibold text-slate-500">
          {isCompleted
            ? t('Completed {value1}', { value1: formatPickup(booking.completed_at, '') })
            : t('Pickup {value1}', {
                value1: formatPickup(
                  booking.estimated_pickup_at,
                  booking.intake_status === 'awaiting_intake'
                    ? t('Pending after weighing')
                    : t('No pickup time set'),
                ),
              })}
        </Text>
      </View>

      <View className="mt-3 flex-row items-center gap-2">
        {awaitingIntake ? (
          <Button
            label={t('Receive laundry')}
            size="md"
            loading={busy}
            onPress={() => {
              if (ensureOperationOpen()) setShowReceive(true);
            }}
            className="min-w-0 flex-1 rounded-xl"
          />
        ) : booking.service_mode === 'self_service' ? (
          <View className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-purple-200/60 bg-purple-50 px-3">
            <Feather name="activity" size={13} color="#7C3AED" />
            <Text className="ml-1.5 text-xs font-bold text-purple-900">
              {t('Customer DIY · Monitoring')}
            </Text>
          </View>
        ) : booking.status === 'pending' && !booking.assigned_staff_id ? (
          <Button
            label={t('Claim')}
            size="md"
            loading={busy}
            disabled={operationClosed}
            onPress={() => onClaim(booking)}
            className="min-w-0 flex-1 rounded-xl"
          />
        ) : actionStatus && booking.assigned_staff_id ? (
          <Button
            label={machineBlockReason ?? actionLabel}
            size="md"
            loading={busy}
            disabled={operationClosed || !!machineBlockReason}
            accessibilityState={{ disabled: busy || !!machineBlockReason }}
            onPress={() => onAdvance(booking)}
            className="min-w-0 flex-1 rounded-xl"
          />
        ) : isCancelled ? (
          <View className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-rose-200/60 bg-rose-50 px-3">
            <Feather name="x-circle" size={13} color="#BE123C" />
            <Text className="ml-1.5 text-xs font-extrabold text-rose-700">{t('Cancelled')}</Text>
          </View>
        ) : isCompleted ? (
          <View className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-emerald-200/60 bg-emerald-50 px-3">
            <Feather name="check-circle" size={13} color="#047857" />
            <Text
              className="ml-1.5 shrink text-xs font-extrabold text-emerald-700"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {t('Work closed')}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => onPress(booking)}
            activeOpacity={0.8}
            className="h-11 flex-1 items-center justify-center rounded-xl bg-slate-100 px-3"
          >
            <Text className="text-center text-xs font-bold text-slate-600">
              {t('Pending intake')}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => onPress(booking)}
          activeOpacity={0.8}
          className="h-11 items-center justify-center rounded-xl border border-slate-200 bg-white"
          style={{ width: 84, minWidth: 84, flexShrink: 0 }}
        >
          <Text className="text-xs font-black text-slate-700">{t('Details')}</Text>
        </TouchableOpacity>
      </View>
      {showReceive && (
        <ReceiveLaundryModal booking={booking} onClose={() => setShowReceive(false)} />
      )}
    </View>
  );
});
