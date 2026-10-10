import { themeStyle, themeColor, useTheme } from '@/theme';
import { getServiceTypeLabel, getBookingStatusLabel } from '@/localization/labels';
import { useTranslation } from '@/localization';
import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Booking } from '@/types/booking';
import { STATUS_CONFIG } from '@/features/shared/booking';
import { staffHomeStyles as styles } from './home-styles';

interface StaffHomeTurnoverProps {
  items: Booking[];
  isLoading: boolean;
  onOpenBooking: (id: number) => void;
  onViewAll: () => void;
}

export const StaffHomeTurnover = React.memo(function StaffHomeTurnover({
  items,
  isLoading,
  onOpenBooking,
  onViewAll,
}: StaffHomeTurnoverProps) {
  useTheme();
  const { t } = useTranslation();
  return (
    <View className="px-5 pt-5">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-1 pr-2">
          <Text
            numberOfLines={1}
            className="text-base font-extrabold text-slate-900 dark:text-slate-100"
          >
            {t('Active Turnover')}
          </Text>
          <Text className="text-[11px] font-semibold text-slate-400 mt-0.5 dark:text-slate-400">
            {items.length
              ? t('{value1} ticket{value2} needing action', {
                  value1: items.length,
                  value2: items.length === 1 ? '' : 's',
                })
              : t('Nothing in progress')}
          </Text>
        </View>
        <TouchableOpacity onPress={onViewAll} activeOpacity={0.7}>
          <Text className="text-xs font-bold text-primary">{t('View all')}</Text>
        </TouchableOpacity>
      </View>

      <View className="gap-2.5">
        {isLoading && !items.length ? (
          <View style={themeStyle(styles.taskCard)} className="justify-center">
            <ActivityIndicator size="small" color={themeColor('#01B5E5')} />
            <Text className="ml-2.5 text-xs font-semibold text-slate-400 dark:text-slate-400">
              {t('Loading live queue…')}
            </Text>
          </View>
        ) : items.length ? (
          items.map((booking) => {
            const config = STATUS_CONFIG[booking.status];
            const awaitingIntake = booking.intake_status === 'awaiting_intake';

            return (
              <View key={booking.id} style={themeStyle(styles.taskCard)}>
                <View className="flex-1 min-w-0 pr-3">
                  <Text
                    className="text-sm font-extrabold text-slate-900 dark:text-slate-100"
                    numberOfLines={1}
                  >
                    {booking.booking_code} ·{' '}
                    {getServiceTypeLabel(booking.service_type, booking.service_type_label)}
                  </Text>
                  <Text
                    className="mt-1 text-xs text-slate-400 dark:text-slate-400"
                    numberOfLines={1}
                  >
                    <Text className="font-semibold text-slate-600 dark:text-slate-300">
                      {booking.customer_name}
                    </Text>
                    {!awaitingIntake ? (
                      <>
                        {' • '}
                        <Text className="text-xs text-slate-400 dark:text-slate-400">
                          {booking.weight_kg == null
                            ? t('Pending after weighing')
                            : `${Number(booking.weight_kg).toFixed(1)} KG`}
                        </Text>
                        {' • '}
                        <Text className="text-xs text-slate-400 dark:text-slate-400">
                          {booking.assigned_machine?.code ?? t('Unassigned')}
                        </Text>
                      </>
                    ) : null}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2 shrink-0">
                  <View
                    className="rounded-full px-2.5 py-1"
                    style={themeStyle({
                      backgroundColor: config?.background ?? '#F1F5F9',
                      maxWidth: 120,
                    })}
                  >
                    <Text
                      className="text-[11px] font-extrabold"
                      style={themeStyle({ color: config?.color ?? '#475569' })}
                      numberOfLines={1}
                    >
                      {awaitingIntake
                        ? t('Awaiting weighing')
                        : getBookingStatusLabel(
                            booking.status,
                            config?.label ?? booking.status_label,
                          )}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => onOpenBooking(booking.id)}
                    activeOpacity={0.7}
                    style={themeStyle(styles.taskActionBtn)}
                    accessibilityLabel={booking.booking_code}
                  >
                    <Feather name="arrow-right" size={14} color={themeColor('#334155')} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        ) : (
          <View className="items-center rounded-[20px] border border-dashed border-slate-200 bg-white px-6 py-8 dark:border-slate-700 dark:bg-slate-900">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <Feather name="inbox" size={22} color={themeColor('#01B5E5')} />
            </View>
            <Text className="mt-3 text-sm font-black text-slate-900 dark:text-slate-100">
              {t('Queue is clear')}
            </Text>
            <Text className="mt-1 text-center text-xs font-medium text-slate-400 dark:text-slate-400">
              {t('New drop-offs will appear here. Tap + to create a walk-in ticket.')}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
});
