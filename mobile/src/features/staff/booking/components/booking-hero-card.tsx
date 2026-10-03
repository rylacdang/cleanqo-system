import { getBookingStatusLabel, getServiceModeLabel } from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Booking } from '@/types/booking';
import {
  getPendingMachineTypes,
  machineQueueLabel,
} from '@/features/shared/booking/utils/machines';
import { STATUS_CONFIG } from '@/features/shared/booking';
import { useFormatDate } from '@/hooks/use-format-date';

interface BookingHeroCardProps {
  booking: Booking;
  onCallCustomer: () => void;
  onMessageCustomer?: () => void;
  className?: string;
}

export const BookingHeroCard = React.memo(function BookingHeroCard({
  booking,
  onCallCustomer,
  onMessageCustomer,
  className,
}: BookingHeroCardProps) {
  const currentStatusConfig = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
  const { formatDateTime } = useFormatDate();
  const isSelfService = booking.service_mode === 'self_service';
  const hasPhone = Boolean(booking.customer_phone);
  const pendingMachineTypes = getPendingMachineTypes(booking);

  const { t } = useTranslation();
  return (
    <View
      className={
        className ??
        'mx-5 mt-3.5 overflow-hidden rounded-[26px] bg-white p-5 border border-slate-100'
      }
      style={shadows.card}
    >
      {/* Header bar: Status badge & Client classification */}
      <View className="flex-row items-center justify-between">
        <View
          className="self-start rounded-full px-3 py-1 border flex-row items-center"
          style={{
            backgroundColor: currentStatusConfig.background,
            borderColor: currentStatusConfig.borderColor,
          }}
        >
          <Feather name={currentStatusConfig.icon} size={12} color={currentStatusConfig.color} />
          <Text
            numberOfLines={1}
            className="ml-1.5 text-[11px] font-black uppercase tracking-wider"
            style={{
              color: currentStatusConfig.color,
              includeFontPadding: false,
            }}
          >
            {getBookingStatusLabel(booking.status, booking.status_label) ||
              currentStatusConfig.label}
          </Text>
        </View>

        <View className="rounded-full bg-slate-100 px-2.5 py-1">
          <Text className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
            {booking.customer_id ? t('Registered Client') : t('Walk-in Guest')}
          </Text>
        </View>
      </View>

      {/* Main Status heading & description */}
      <View className="mt-3">
        <Text className="text-2xl font-black text-slate-900 tracking-tight">
          {currentStatusConfig.label}
        </Text>
        <Text className="mt-0.5 text-xs font-medium text-slate-500 leading-4">
          {currentStatusConfig.description}
        </Text>
      </View>

      {/* Customer profile and direct contact hub */}
      <View className="mt-4 rounded-2xl bg-slate-50/80 p-3.5 border border-slate-100">
        <View className="flex-row items-center">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
            <Feather name="user" size={20} color="#01B5E5" />
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-sm font-black text-slate-900 tracking-tight" numberOfLines={1}>
              {booking.customer_name || 'Walk-in Customer'}
            </Text>
            <Text className="text-xs font-semibold text-slate-500 mt-0.5">
              {booking.customer_phone || 'No phone number provided'}
            </Text>
          </View>
        </View>

        {/* Quick communication action buttons */}
        {hasPhone && (
          <View className="mt-3 flex-row gap-2 border-t border-slate-200/60 pt-2.5">
            <TouchableOpacity
              onPress={onCallCustomer}
              activeOpacity={0.8}
              className="flex-1 flex-row items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/80 py-2.5 px-3"
            >
              <Feather name="phone" size={14} color="#059669" />
              <Text className="ml-2 text-xs font-black text-emerald-800">{t('Call')}</Text>
            </TouchableOpacity>

            {onMessageCustomer && (
              <TouchableOpacity
                onPress={onMessageCustomer}
                activeOpacity={0.8}
                className="flex-1 flex-row items-center justify-center rounded-xl bg-primary py-2.5 px-3"
              >
                <Feather name="message-square" size={14} color="#FFFFFF" />
                <Text className="ml-2 text-xs font-black text-white">{t('Message')}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Machine, staff & operational tags */}
      <View className="mt-4 flex-row flex-wrap gap-2 border-t border-slate-100 pt-3.5">
        {booking.assigned_washer ? (
          <View className="flex-row items-center rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-1.5">
            <Feather name="droplet" size={13} color="#0284C7" />
            <Text className="ml-1.5 text-xs font-black text-sky-800">
              {t('Washer:')} {booking.assigned_washer.code}
            </Text>
          </View>
        ) : null}

        {booking.assigned_dryer ? (
          <View className="flex-row items-center rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-1.5">
            <Feather name="wind" size={13} color="#D97706" />
            <Text className="ml-1.5 text-xs font-black text-amber-800">
              {t('Dryer:')} {booking.assigned_dryer.code}
            </Text>
          </View>
        ) : null}
        {pendingMachineTypes.map((type) => (
          <View
            key={type}
            className="flex-row items-center rounded-xl border border-dashed border-amber-300 bg-amber-50 px-3 py-1.5"
          >
            <Feather name={type === 'washer' ? 'droplet' : 'wind'} size={13} color="#D97706" />
            <Text className="ml-1.5 text-xs font-bold text-amber-800">
              {type === 'washer' ? t('Washer pending') : t('Dryer pending')}
            </Text>
          </View>
        ))}

        {!booking.assigned_washer && !booking.assigned_dryer && !machineQueueLabel(booking) && (
          <View className="flex-row items-center rounded-xl bg-slate-50 px-3 py-1.5 border border-slate-100">
            <Feather name="disc" size={13} color="#01B5E5" />
            <Text className="ml-1.5 text-xs font-bold text-slate-700">
              {booking.assigned_machine
                ? t('Unit: {value1}', { value1: booking.assigned_machine.code })
                : t('Machine: Unassigned')}
            </Text>
          </View>
        )}

        <View className="flex-row items-center rounded-xl bg-slate-50 px-3 py-1.5 border border-slate-100">
          <Feather name="user" size={13} color="#64748B" />
          <Text className="ml-1.5 text-xs font-bold text-slate-700">
            {booking.assigned_staff?.name
              ? t('Staff: {value1}', { value1: booking.assigned_staff.name })
              : t('Staff: Unassigned')}
          </Text>
        </View>

        <View className="flex-row items-center rounded-xl bg-slate-50 px-3 py-1.5 border border-slate-100">
          <Feather name="tag" size={13} color="#64748B" />
          <Text className="ml-1.5 text-xs font-bold text-slate-700">
            {getServiceModeLabel(booking.service_mode, booking.service_mode_label) ||
              (isSelfService ? t('Self-Service') : t('Drop-off'))}
          </Text>
        </View>

        {booking.estimated_pickup_at && (
          <View className="flex-row items-center rounded-xl bg-amber-50 px-3 py-1.5 border border-amber-200/70">
            <Feather name="clock" size={13} color="#D97706" />
            <Text className="ml-1.5 text-xs font-bold text-amber-800">
              {t('Est:')} {formatDateTime(booking.estimated_pickup_at)}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
});
