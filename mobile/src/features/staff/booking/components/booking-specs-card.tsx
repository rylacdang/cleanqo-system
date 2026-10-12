import { themeStyle, themeColor, useTheme } from '@/theme';
import {
  formatBookingTotal,
  formatMeasuredLoads,
} from '@/features/shared/booking/utils/intake-display';
import {
  getServiceModeLabel,
  getServiceTypeLabel,
  getPaymentStatusLabel,
} from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, View } from 'react-native';
import { shadows } from '@/constants/shadows';
import Feather from '@expo/vector-icons/Feather';
import { Button } from '@/components/ui/button';
import { Booking } from '@/types/booking';
import { useFormatDate } from '@/hooks/use-format-date';

interface BookingSpecsCardProps {
  booking: Booking;
  onCorrectIntake?: () => void;
  isMutating?: boolean;
}

export const BookingSpecsCard = React.memo(function BookingSpecsCard({
  booking,
  onCorrectIntake,
  isMutating = false,
}: BookingSpecsCardProps) {
  useTheme();
  const { t } = useTranslation();
  const { formatDateTime } = useFormatDate();
  return (
    <View
      className="mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100 dark:bg-slate-900 dark:border-slate-800"
      style={themeStyle(shadows.card)}
    >
      <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400 dark:text-slate-400">
        {t('Booking Specifications')}
      </Text>

      <View className="mt-3 gap-3">
        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('Service Mode')}
          </Text>
          <Text className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {getServiceModeLabel(booking.service_mode, booking.service_mode_label)}
          </Text>
        </View>

        <View className="flex-row items-baseline justify-between gap-3 border-b border-slate-100 pb-2.5 dark:border-slate-800">
          <Text
            className="shrink-0 text-xs font-semibold leading-[18px] text-slate-500 dark:text-slate-400"
            style={{ includeFontPadding: false }}
          >
            {t('Service Type')}
          </Text>
          <Text
            className="min-w-0 flex-1 text-right text-xs font-bold leading-[18px] text-slate-900 dark:text-slate-100"
            style={{ includeFontPadding: false }}
          >
            {getServiceTypeLabel(booking.service_type, booking.service_type_label)}
          </Text>
        </View>

        <View className="flex-row items-baseline justify-between gap-3 border-b border-slate-100 pb-2.5 dark:border-slate-800">
          <Text
            className="shrink-0 text-xs font-semibold leading-[18px] text-slate-500 dark:text-slate-400"
            style={{ includeFontPadding: false }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {t('Weight & Loads')}
          </Text>
          <Text
            className="min-w-0 flex-1 text-right text-xs font-bold leading-[18px] text-slate-900 dark:text-slate-100"
            style={{ includeFontPadding: false }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {formatMeasuredLoads(booking)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('Dropped Off At')}
          </Text>
          <Text className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {booking.intake_status === 'awaiting_intake'
              ? t('Pending after weighing')
              : formatDateTime(booking.dropped_off_at || booking.created_at)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
          <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('Estimated Pickup')}
          </Text>
          <Text className="text-xs font-bold text-primary">
            {booking.estimated_pickup_at
              ? formatDateTime(booking.estimated_pickup_at)
              : t('Pending after weighing')}
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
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
              {getPaymentStatusLabel(booking.payment_status)} ({booking.payment_method})
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between gap-3 pt-1">
          <Text
            className="shrink-0 text-sm font-black text-slate-900 dark:text-slate-100"
            numberOfLines={1}
          >
            {t('Total Amount')}
          </Text>
          <Text
            className="min-w-0 flex-1 text-right text-lg font-black text-slate-900 dark:text-slate-100"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {formatBookingTotal(booking)}
          </Text>
        </View>
      </View>

      {booking.items && booking.items.length > 0 ? (
        <View className="mt-4 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80 dark:bg-slate-950 dark:border-slate-700/80">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('Add-on Detergents & Supplies (')}
              {booking.items.length})
            </Text>
            <Text className="text-xs font-black text-[#01B5E5]">
              +₱
              {Number(
                booking.supplies_total ??
                  booking.items.reduce((sum, item) => sum + Number(item.subtotal), 0),
              ).toFixed(2)}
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

      {booking.special_notes ? (
        <View className="mt-4 rounded-2xl bg-amber-50 p-3.5 border border-amber-200 dark:bg-amber-950 dark:border-amber-800">
          <Text className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            {t('Special Instructions')}
          </Text>
          <Text className="mt-1 text-xs font-medium text-amber-900 leading-4 dark:text-amber-300">
            {booking.special_notes}
          </Text>
        </View>
      ) : null}
      {onCorrectIntake && (
        <Button
          label={t('Correct intake')}
          variant="outline"
          size="md"
          onPress={onCorrectIntake}
          disabled={isMutating}
          leftIcon={<Feather name="edit-3" size={16} color={themeColor('#475569')} />}
          className="mt-4"
        />
      )}
    </View>
  );
});
