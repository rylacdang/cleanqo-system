import { themeStyle, themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import { getServiceTypeLabel } from '@/localization/labels';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BaseModal } from '@/components/ui/modal';
import { withLazyModal } from '@/components/ui/lazy-modal';
import { Booking } from '@/types/booking';
import { getCustomerBookingStatusLabel } from '@/features/customer/laundry/utils/booking-labels';
import { customerHomeStyles as styles } from './home-styles';

interface CustomerHomeNotificationsSheetProps {
  visible: boolean;
  inProgress: Booking[];
  ready: Booking[];
  recentDone: Booking[];
  onClose: () => void;
  onOpenLaundry: () => void;
  onOpenHistory: () => void;
}

const CustomerHomeNotificationsSheetContent = React.memo(function CustomerHomeNotificationsSheet({
  visible,
  inProgress,
  ready,
  recentDone,
  onClose,
  onOpenLaundry,
  onOpenHistory,
}: CustomerHomeNotificationsSheetProps) {
  useTheme();
  const { t } = useTranslation();
  const total = inProgress.length + ready.length + recentDone.length;

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      variant="bottom-sheet"
      title={t('Notifications')}
      subtitle={
        total
          ? t('{value1} update{value2} on your laundry', {
              value1: total,
              value2: total === 1 ? '' : 's',
            })
          : t('You are all caught up')
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 12, gap: 12 }}
        style={{ maxHeight: 380 }}
      >
        {total === 0 ? (
          <View className="items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 dark:border-slate-700 dark:bg-slate-950">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <Feather name="bell" size={22} color={themeColor('#01B5E5')} />
            </View>
            <Text className="mt-3 text-sm font-black text-slate-900 dark:text-slate-100">
              {t('All caught up')}
            </Text>
            <Text className="mt-1 text-center text-xs font-medium text-slate-400 dark:text-slate-400">
              {t('New updates on your laundry orders will appear here.')}
            </Text>
          </View>
        ) : (
          <>
            {ready.length ? (
              <View className="gap-2">
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  {ready.some((booking) => booking.service_mode === 'self_service')
                    ? t('Laundry ready')
                    : t('Ready for pickup')}{' '}
                  • {ready.length}
                </Text>
                {ready.map((booking) => (
                  <TouchableOpacity
                    key={booking.id}
                    onPress={onOpenLaundry}
                    activeOpacity={0.8}
                    style={themeStyle(styles.pickerRow)}
                  >
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-900">
                      <Feather name="package" size={16} color={themeColor('#7C3AED')} />
                    </View>
                    <View className="flex-1 px-2.5">
                      <Text
                        className="text-xs font-black text-slate-900 dark:text-slate-100"
                        numberOfLines={1}
                      >
                        {t('Order #')}
                        {booking.booking_code} {t('is ready')}
                      </Text>
                      <Text
                        className="text-[11px] font-semibold text-slate-400 mt-0.5 dark:text-slate-400"
                        numberOfLines={1}
                      >
                        {getServiceTypeLabel(booking.service_type, booking.service_type_label)} •{' '}
                        {booking.service_mode === 'self_service'
                          ? t('collect your laundry and finish your session')
                          : t('pick it up at the counter')}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={themeColor('#94A3B8')} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {inProgress.length ? (
              <View className="gap-2">
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  {t('Being processed •')}
                  {inProgress.length}
                </Text>
                {inProgress.map((booking) => (
                  <TouchableOpacity
                    key={booking.id}
                    onPress={onOpenLaundry}
                    activeOpacity={0.8}
                    style={themeStyle(styles.pickerRow)}
                  >
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-sky-100 dark:bg-sky-900">
                      <Feather name="refresh-cw" size={16} color={themeColor('#0284C7')} />
                    </View>
                    <View className="flex-1 px-2.5">
                      <Text
                        className="text-xs font-black text-slate-900 dark:text-slate-100"
                        numberOfLines={1}
                      >
                        {t('Order #')}
                        {booking.booking_code} • {getCustomerBookingStatusLabel(booking)}
                      </Text>
                      <Text
                        className="text-[11px] font-semibold text-slate-400 mt-0.5 dark:text-slate-400"
                        numberOfLines={1}
                      >
                        {getServiceTypeLabel(booking.service_type, booking.service_type_label)}{' '}
                        {t('• tap to track progress')}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={themeColor('#94A3B8')} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {recentDone.length ? (
              <View className="gap-2">
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  {t('Recently completed •')}
                  {recentDone.length}
                </Text>
                {recentDone.map((booking) => (
                  <TouchableOpacity
                    key={booking.id}
                    onPress={onOpenHistory}
                    activeOpacity={0.8}
                    style={themeStyle(styles.pickerRow)}
                  >
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900">
                      <Feather name="check-circle" size={16} color={themeColor('#047857')} />
                    </View>
                    <View className="flex-1 px-2.5">
                      <Text
                        className="text-xs font-black text-slate-900 dark:text-slate-100"
                        numberOfLines={1}
                      >
                        {t('Order #')}
                        {booking.booking_code} {t('completed')}
                      </Text>
                      <Text
                        className="text-[11px] font-semibold text-slate-400 mt-0.5 dark:text-slate-400"
                        numberOfLines={1}
                      >
                        {getServiceTypeLabel(booking.service_type, booking.service_type_label)}{' '}
                        {t('• view it in your history')}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={themeColor('#94A3B8')} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </BaseModal>
  );
});

export const CustomerHomeNotificationsSheet = withLazyModal(CustomerHomeNotificationsSheetContent);
