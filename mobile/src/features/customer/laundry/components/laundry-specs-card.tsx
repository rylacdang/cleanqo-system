import { themeStyle, themeColor, useTheme } from '@/theme';
import {
  formatBookingTotal,
  formatMeasuredLoads,
} from '@/features/shared/booking/utils/intake-display';
import {
  getServiceTypeLabel,
  getServiceModeLabel,
  getPaymentStatusLabel,
} from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Booking } from '@/types/booking';
import { useFormatDate } from '@/hooks/use-format-date';

interface BookingSpecsCardProps {
  booking: Booking;
  className?: string;
}

export const BookingSpecsCard = React.memo(function BookingSpecsCard({
  booking,
  className,
}: BookingSpecsCardProps) {
  useTheme();
  const { t } = useTranslation();
  const { formatDateTime } = useFormatDate();
  const suppliesTotal =
    booking.supplies_total ??
    (booking.items ? booking.items.reduce((sum, item) => sum + Number(item.subtotal || 0), 0) : 0);

  return (
    <View
      className={
        className ??
        'mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100 dark:bg-slate-900 dark:border-slate-800'
      }
      style={themeStyle(shadows.card)}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
        <View className="flex-row items-center">
          <View className="h-7 w-7 items-center justify-center rounded-lg bg-slate-100 mr-2 dark:bg-slate-800">
            <Feather name="file-text" size={13} color={themeColor('#475569')} />
          </View>
          <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-700 dark:text-slate-200">
            {t('Order Specifications')}
          </Text>
        </View>

        <View className="rounded-full bg-slate-100 px-2.5 py-0.5 dark:bg-slate-800">
          <Text className="text-[10px] font-black text-slate-500 dark:text-slate-400">
            #{booking.booking_code}
          </Text>
        </View>
      </View>

      {/* Key-Value Details */}
      <View className="mt-3 gap-3">
        <View className="flex-row items-center justify-between border-b border-slate-100/70 pb-2.5 dark:border-slate-800/70">
          <Text className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('Service Plan')}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            className="ml-3 flex-1 text-right text-xs font-bold text-slate-900 dark:text-slate-100"
          >
            {getServiceTypeLabel(booking.service_type, booking.service_type_label)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100/70 pb-2.5 dark:border-slate-800/70">
          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('Service Mode')}
          </Text>
          <Text className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {getServiceModeLabel(booking.service_mode, booking.service_mode_label) ||
              (booking.service_mode === 'self_service' ? t('Self-Service') : t('Drop-off'))}
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100/70 pb-2.5 dark:border-slate-800/70">
          <Text
            numberOfLines={1}
            className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400"
          >
            {t('Weight & Loads')}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            className="ml-3 flex-1 text-right text-xs font-bold text-slate-900 dark:text-slate-100"
          >
            {formatMeasuredLoads(booking)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100/70 pb-2.5 dark:border-slate-800/70">
          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {booking.service_mode === 'self_service' ? t('Booked At') : t('Intake Timestamp')}
          </Text>
          <Text className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {booking.intake_status === 'awaiting_intake'
              ? t('Pending after weighing')
              : formatDateTime(booking.dropped_off_at || booking.created_at)}
          </Text>
        </View>

        {booking.estimated_pickup_at ? (
          <View className="flex-row items-center justify-between border-b border-slate-100/70 pb-2.5 dark:border-slate-800/70">
            <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {booking.service_mode === 'self_service' ? t('Estimated Finish') : t('Target Pickup')}
            </Text>
            <Text className="text-xs font-bold text-[#01B5E5]">
              {booking.estimated_pickup_at
                ? formatDateTime(booking.estimated_pickup_at)
                : t('Pending after weighing')}
            </Text>
          </View>
        ) : booking.intake_status === 'awaiting_intake' ? (
          <View className="flex-row flex-wrap items-center justify-between gap-2 border-b border-slate-100/70 pb-2.5 dark:border-slate-800/70">
            <Text className="text-xs text-slate-500 dark:text-slate-400">{t('Target Pickup')}</Text>
            <Text className="text-xs text-slate-700 dark:text-slate-200">
              {t('Pending after weighing')}
            </Text>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between border-b border-slate-100/70 pb-2.5 dark:border-slate-800/70">
          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('Payment Status')}
          </Text>
          <View
            className={`rounded-full px-2.5 py-0.5 ${
              booking.payment_status === 'paid'
                ? 'bg-emerald-100 dark:bg-emerald-900'
                : 'bg-amber-100 dark:bg-amber-900'
            }`}
          >
            <Text
              className={`text-[10px] font-black uppercase tracking-wider ${
                booking.payment_status === 'paid'
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-amber-800 dark:text-amber-300'
              }`}
            >
              {getPaymentStatusLabel(booking.payment_status)} (
              {booking.payment_method?.toUpperCase() || 'CASH'})
            </Text>
          </View>
        </View>

        {/* Grand Total */}
        <View className="flex-row items-center justify-between pt-1">
          <Text className="text-sm font-black text-slate-900 dark:text-slate-100">
            {t('Total Amount')}
          </Text>
          <Text className="text-xl font-black text-slate-900 dark:text-slate-100">
            {formatBookingTotal(booking)}
          </Text>
        </View>
      </View>

      {/* Add-on Detergents & Supplies */}
      {booking.items && booking.items.length > 0 ? (
        <View className="mt-4 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80 dark:bg-slate-950 dark:border-slate-700/80">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <Feather name="layers" size={12} color={themeColor('#64748B')} />
              <Text className="ml-1.5 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('Add-on Supplies (')}
                {booking.items.length})
              </Text>
            </View>
            <Text className="text-xs font-black text-[#01B5E5]">
              +₱{Number(suppliesTotal).toFixed(2)}
            </Text>
          </View>
          <View className="gap-1.5">
            {booking.items.map((item) => (
              <View key={item.id} className="flex-row items-center gap-2">
                <Text
                  className="min-w-0 flex-1 text-xs text-slate-700 font-medium dark:text-slate-200"
                  style={{ maxWidth: '70%' }}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.quantity}x {item.supply_name}
                </Text>
                <Text className="ml-auto shrink-0 text-right text-xs font-bold text-slate-900 dark:text-slate-100">
                  ₱{Number(item.subtotal).toFixed(2)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Special Instructions */}
      {booking.special_notes ? (
        <View className="mt-3.5 rounded-2xl bg-amber-50/90 p-3.5 border border-amber-200 dark:bg-amber-950/90 dark:border-amber-800">
          <View className="flex-row items-center">
            <Feather name="info" size={13} color={themeColor('#D97706')} />
            <Text className="ml-1.5 text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
              {t('Special Instructions')}
            </Text>
          </View>
          <Text className="mt-1 text-xs font-medium text-amber-900 leading-4 dark:text-amber-300">
            {booking.special_notes}
          </Text>
        </View>
      ) : null}
    </View>
  );
});
