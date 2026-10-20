import { themeStyle, themeColor, useTheme } from '@/theme';
import { formatQueuePriority } from '@/features/shared/booking/utils/intake-display';
import { useTranslation } from '@/localization';
import { getBookingStatusLabel } from '@/localization/labels';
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
  useTheme();
  const { t } = useTranslation();
  const priorityLabel = formatQueuePriority(booking);
  const currentStatusConfig =
    booking.intake_status === 'awaiting_intake' && booking.status === 'pending'
      ? {
          ...STATUS_CONFIG.pending,
          label: t('Awaiting weighing'),
          description: t('Staff will confirm the total after weighing.'),
        }
      : (STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending);
  const { formatDateTime } = useFormatDate();
  const hasPhone = Boolean(booking.customer_phone?.trim());
  const pendingMachineTypes = getPendingMachineTypes(booking);

  return (
    <View
      className={
        className ??
        'mx-5 mt-3.5 overflow-hidden rounded-[26px] bg-white p-5 border border-slate-100 dark:bg-slate-900 dark:border-slate-800'
      }
      style={themeStyle(shadows.card)}
    >
      {/* Current booking status */}
      <View className="flex-row items-center gap-2">
        <View
          className="min-w-0 shrink rounded-full px-2.5 py-1.5 border flex-row items-center"
          style={themeStyle({
            backgroundColor: currentStatusConfig.background,
            borderColor: currentStatusConfig.borderColor,
          })}
        >
          <Feather
            name={currentStatusConfig.icon}
            size={12}
            color={themeColor(currentStatusConfig.color)}
          />
          <Text
            numberOfLines={1}
            className="ml-1.5 shrink text-[10px] font-black uppercase tracking-wide"
            style={themeStyle({
              color: currentStatusConfig.color,
              includeFontPadding: false,
            })}
          >
            {(booking.intake_status === 'awaiting_intake' && booking.status === 'pending'
              ? t('Awaiting weighing')
              : getBookingStatusLabel(booking.status, booking.status_label)) ||
              currentStatusConfig.label}
          </Text>
        </View>
        {priorityLabel ? (
          <View className="min-w-0 shrink flex-row items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 dark:border-sky-800 dark:bg-sky-950">
            <Feather name="award" size={12} color={themeColor('#0284C7')} />
            <Text
              numberOfLines={1}
              className="shrink text-[10px] font-bold text-sky-700 dark:text-sky-400"
            >
              {priorityLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Main Status heading & description */}
      <View className="mt-3">
        <Text className="text-2xl font-black text-slate-900 tracking-tight dark:text-slate-100">
          {currentStatusConfig.label}
        </Text>
        <Text className="mt-0.5 text-xs font-medium text-slate-500 leading-4 dark:text-slate-400">
          {currentStatusConfig.description}
        </Text>
      </View>

      {/* Customer profile and direct contact hub */}
      <View className="mt-4 rounded-2xl bg-slate-50/80 p-3.5 border border-slate-100 dark:bg-slate-950/80 dark:border-slate-800">
        <View className="flex-row items-center">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
            <Feather name="user" size={20} color={themeColor('#01B5E5')} />
          </View>
          <View className="ml-3 flex-1">
            <Text
              className="text-sm font-black text-slate-900 tracking-tight dark:text-slate-100"
              numberOfLines={1}
            >
              {booking.customer_name || t('Walk-in Customer')}
            </Text>
            <Text className="text-xs font-semibold text-slate-500 mt-0.5 dark:text-slate-400">
              {booking.customer_phone || t('No phone number provided')}
            </Text>
          </View>
        </View>

        {/* Quick communication action buttons */}
        <View className="mt-3 flex-row gap-2 border-t border-slate-200/60 pt-2.5 dark:border-slate-700/60">
          <TouchableOpacity
            onPress={onCallCustomer}
            disabled={!hasPhone}
            accessibilityRole="button"
            accessibilityLabel={hasPhone ? t('Call') : t('No phone number provided')}
            accessibilityState={{ disabled: !hasPhone }}
            style={{ opacity: hasPhone ? 1 : 0.4 }}
            activeOpacity={0.8}
            className="flex-1 flex-row items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/80 py-2.5 px-3 dark:bg-emerald-950 dark:border-emerald-800/80"
          >
            <Feather name="phone" size={14} color={themeColor('#059669')} />
            <Text className="ml-2 text-xs font-black text-emerald-800 dark:text-emerald-300">
              {t('Call')}
            </Text>
          </TouchableOpacity>

          {onMessageCustomer && (
            <TouchableOpacity
              onPress={onMessageCustomer}
              activeOpacity={0.8}
              className="flex-1 flex-row items-center justify-center rounded-xl bg-primary py-2.5 px-3"
            >
              <Feather name="message-square" size={14} color={themeColor('#FFFFFF')} />
              <Text className="ml-2 text-xs font-black text-white">{t('Message')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Machine assignment and queue badges */}
      <View className="mt-4 flex-row flex-wrap gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
        {booking.assigned_washer ? (
          <View className="flex-row items-center rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-1.5">
            <Feather name="droplet" size={13} color={themeColor('#0284C7')} />
            <Text className="ml-1.5 text-xs font-black text-sky-800 dark:text-sky-300">
              {t('Washer:')} {booking.assigned_washer.code}
            </Text>
          </View>
        ) : null}

        {booking.assigned_dryer ? (
          <View className="flex-row items-center rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-1.5">
            <Feather name="wind" size={13} color={themeColor('#D97706')} />
            <Text className="ml-1.5 text-xs font-black text-amber-800 dark:text-amber-300">
              {t('Dryer:')} {booking.assigned_dryer.code}
            </Text>
          </View>
        ) : null}
        {pendingMachineTypes.map((type) => (
          <View
            key={type}
            className="flex-row items-center rounded-xl border border-dashed border-amber-300 bg-amber-50 px-3 py-1.5 dark:bg-amber-950"
          >
            <Feather
              name={type === 'washer' ? 'droplet' : 'wind'}
              size={13}
              color={themeColor('#D97706')}
            />
            <Text className="ml-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              {type === 'washer' ? t('Washer pending') : t('Dryer pending')}
            </Text>
          </View>
        ))}

        {!booking.assigned_washer && !booking.assigned_dryer && !machineQueueLabel(booking) && (
          <View className="flex-row items-center rounded-xl bg-slate-50 px-3 py-1.5 border border-slate-100 dark:bg-slate-950 dark:border-slate-800">
            <Feather name="disc" size={13} color={themeColor('#01B5E5')} />
            <Text className="ml-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              {booking.assigned_machine
                ? t('Unit: {value1}', { value1: booking.assigned_machine.code })
                : t('Machine: Unassigned')}
            </Text>
          </View>
        )}
      </View>

      <View className="mt-3 gap-2">
        <View className="flex-row items-start">
          <Feather name="user" size={13} color={themeColor('#64748B')} />
          <Text className="ml-2 flex-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {booking.assigned_staff?.name
              ? t('Staff: {value1}', { value1: booking.assigned_staff.name })
              : t('Staff: Unassigned')}
          </Text>
        </View>

        {booking.estimated_pickup_at && (
          <View className="flex-row items-start">
            <Feather name="clock" size={13} color={themeColor('#64748B')} />
            <Text className="ml-2 flex-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t('Estimated Pickup')}: {formatDateTime(booking.estimated_pickup_at)}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
});
