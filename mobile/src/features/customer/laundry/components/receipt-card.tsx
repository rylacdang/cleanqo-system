import { themeStyle, useTheme } from '@/theme';
import { formatBookingTotal } from '@/features/shared/booking/utils/intake-display';
import { getServiceTypeLabel, getPaymentStatusLabel } from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { useFormatDate } from '@/hooks/use-format-date';
import { Booking } from '@/types/booking';

/**
 * Keepsake receipt card styled after a classic top-up success slip.
 */
interface ReceiptCardProps {
  booking: Booking;
  onDone: () => void;
  onBookAgain: () => void;
}

// Celebratory mascot shown on completed receipts.
const MASCOT_CELEBRATE = require('../../../../../assets/images/mascots/dynamic-pose-action.avif');

// Calm mascot shown on cancelled receipts.
const MASCOT_DEFAULT = require('../../../../../assets/images/mascots/frontal-standing-post.avif');

export const ReceiptCard = React.memo(function ReceiptCard({
  booking,
  onDone,
  onBookAgain,
}: ReceiptCardProps) {
  useTheme();
  const { t } = useTranslation();
  const { formatDateTime } = useFormatDate();
  const isCancelled = booking.status === 'cancelled';
  const mascot = isCancelled ? MASCOT_DEFAULT : MASCOT_CELEBRATE;

  return (
    <View className="relative mx-5 overflow-hidden rounded-[32px] bg-[#0C4A6E]">
      {/* Confetti sprinkles */}
      <View className="absolute left-6 top-4 h-2.5 w-2.5 rounded-full bg-[#F5A524]" />
      <View className="absolute left-16 top-9 h-1.5 w-8 rounded-full bg-[#7DD3FC] rotate-[-20deg]" />
      <View className="absolute right-8 top-5 h-2 w-2 rounded-full bg-[#F5D020]" />
      <View className="absolute right-16 top-10 h-1.5 w-7 rounded-full bg-[#38BDF8] rotate-[24deg]" />
      <View className="absolute left-1/2 top-3 h-1.5 w-1.5 rounded-full bg-white/70 dark:bg-slate-900/70" />
      <View className="absolute right-5 top-14 h-1.5 w-1.5 rounded-full bg-white/60" />

      {/* Mascot badge overlapping the slip */}
      <View className="z-10 mb-[-58px] mt-9 items-center">
        <View
          className="h-[116px] w-[116px] items-center justify-center rounded-full border-4 border-dashed bg-white dark:bg-slate-900"
          style={themeStyle({ borderColor: '#01B5E5' })}
        >
          <Image
            source={mascot}
            style={{ width: 142, height: 142 }}
            contentFit="contain"
            transition={200}
          />
        </View>
      </View>

      {/* White slip */}
      <View className="mx-4 rounded-t-[28px] bg-white px-5 pb-6 pt-[70px] dark:bg-slate-900">
        <Text className="text-center text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
          {isCancelled
            ? t('Order Cancelled')
            : booking.service_mode === 'self_service'
              ? t('Session Finished')
              : t('Laundry Completed')}
        </Text>
        <Text className="mt-1 text-center text-xs font-medium text-slate-400 dark:text-slate-400">
          {isCancelled
            ? booking.intake_status === 'awaiting_intake'
              ? t('Request cancelled before weighing.')
              : t('This order was cancelled and items were restocked.')
            : booking.service_mode === 'self_service'
              ? t('You have finished your laundry session. Thanks for washing with us!')
              : t('Your laundry has been successfully handed over.')}
        </Text>

        <Text className="mt-5 text-center text-xs font-semibold text-slate-400 dark:text-slate-400">
          {isCancelled ? t('Total') : t('Total Paid')}
        </Text>
        <Text
          className={`mt-1 text-center font-black tracking-tight text-slate-900  dark:text-slate-100 ${booking.total_amount == null ? 'text-lg' : 'text-5xl'}`}
        >
          {formatBookingTotal(booking)}
        </Text>

        {/* Dashed divider with punched notches */}
        <View className="relative mt-6">
          <View
            style={themeStyle({
              borderTopWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: '#E2E8F0',
            })}
          />
          <View
            style={themeStyle({
              position: 'absolute',
              left: -34,
              top: -14,
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: '#0C4A6E',
            })}
          />
          <View
            style={themeStyle({
              position: 'absolute',
              right: -34,
              top: -14,
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: '#0C4A6E',
            })}
          />
        </View>

        {/* Order detail box */}
        <View className="mt-6 gap-3 rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
          <View className="flex-row items-center justify-between">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              {t('Service')}
            </Text>
            <Text className="text-xs font-black text-slate-800 dark:text-slate-200">
              {getServiceTypeLabel(booking.service_type, booking.service_type_label)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              {t('Reference')}
            </Text>
            <Text className="text-xs font-black text-slate-800 dark:text-slate-200">
              #{booking.booking_code}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              {t('Date')}
            </Text>
            <Text className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {formatDateTime(booking.completed_at || booking.dropped_off_at || booking.created_at)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              {t('Payment')}
            </Text>
            <Text className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {booking.payment_method?.toUpperCase() || 'CASH'} •{' '}
              {getPaymentStatusLabel(booking.payment_status)}
            </Text>
          </View>
        </View>

        {/* Mascot sign-off under the slip details */}
        <Text className="pt-5 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
          {isCancelled
            ? t('Bubbles hopes to serve you next time!')
            : t('Bubbles approves this wash!')}
        </Text>

        {/* Actions */}
        <TouchableOpacity
          onPress={onDone}
          activeOpacity={0.85}
          className="mt-5 items-center rounded-2xl bg-primary py-4"
        >
          <Text className="text-sm font-black text-white">{t('Done')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onBookAgain} activeOpacity={0.7} className="mt-2.5 items-center">
          <Text className="text-xs font-black text-primary">
            {isCancelled ? t('Book again') : t('Book another load')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Zigzag slip edge */}
      <View className="mx-4 flex-row justify-between px-1">
        {Array.from({ length: 22 }).map((_, index) => (
          <View
            key={index}
            style={themeStyle({
              width: 11,
              height: 11,
              marginTop: -6,
              backgroundColor: '#FFFFFF',
              transform: [{ rotate: '45deg' }],
            })}
          />
        ))}
      </View>
      <View className="h-6" />
    </View>
  );
});
