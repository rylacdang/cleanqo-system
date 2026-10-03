import { useTranslation } from '@/localization';
import { getServiceTypeLabel } from '@/localization/labels';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Booking } from '@/types/booking';
import { getCustomerBookingStatusLabel } from '@/features/customer/laundry/utils/booking-labels';
import { customerHomeStyles as styles } from './home-styles';

interface CustomerHomeStatusCardProps {
  activeBooking: Booking | null;
  onPress: () => void;
}

export const CustomerHomeStatusCard = React.memo(function CustomerHomeStatusCard({
  activeBooking,
  onPress,
}: CustomerHomeStatusCardProps) {
  const { t } = useTranslation();
  return (
    <View className="px-5 pt-5">
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={onPress}
        style={[styles.statusCard, shadows.card]}
      >
        {activeBooking ? (
          <>
            <View
              style={[
                styles.statusIcon,
                {
                  backgroundColor: activeBooking.status === 'pending' ? '#FEF3C7' : '#E0F2FE',
                },
              ]}
            >
              <Feather
                name={activeBooking.status === 'pending' ? 'clock' : 'refresh-cw'}
                size={18}
                color={activeBooking.status === 'pending' ? '#D97706' : '#0284C7'}
              />
            </View>
            <View className="flex-1 ml-3">
              <View className="flex-row flex-wrap items-center gap-1.5">
                <Text className="text-sm font-extrabold text-slate-900" numberOfLines={1}>
                  {getServiceTypeLabel(
                    activeBooking.service_type,
                    activeBooking.service_type_label,
                  )}
                </Text>
                <View className="rounded-full bg-cyan-50 px-2 py-0.5 border border-cyan-100 shrink-0">
                  <Text className="text-[10px] font-extrabold text-cyan-800">
                    {getCustomerBookingStatusLabel(activeBooking)}
                  </Text>
                </View>
              </View>
              <Text className="text-xs font-medium text-slate-500 mt-0.5" numberOfLines={1}>
                {t('Order #')}
                {activeBooking.booking_code} {t('• Tap to track progress')}
              </Text>
            </View>
          </>
        ) : (
          <>
            <View style={styles.statusIcon}>
              <Feather name="check-circle" size={18} color="#0F9F78" />
            </View>
            <View className="flex-1 ml-3">
              <Text className="text-sm font-extrabold text-slate-900">
                {t('Nothing in progress')}
              </Text>
              <Text className="text-xs font-medium text-slate-500 mt-0.5">
                {t('Your next clean load will show here.')}
              </Text>
            </View>
          </>
        )}
        <Feather name="chevron-right" size={18} color="#94A3B8" />
      </TouchableOpacity>
    </View>
  );
});
