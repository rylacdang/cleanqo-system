import { themeStyle, themeColor, useTheme } from '@/theme';
import { useOperationGuard } from '@/hooks/use-operation-guard';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { customerHomeStyles as styles } from './home-styles';

export interface CustomerHomeService {
  id: string;
  label: string;
  price: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  backgroundColor: string;
  onPress: () => void;
}

interface CustomerHomeServicesProps {
  servicesRef?: React.Ref<View>;
  services: CustomerHomeService[];
}

export const CustomerHomeServices = React.memo(function CustomerHomeServices({
  servicesRef,
  services,
}: CustomerHomeServicesProps) {
  useTheme();
  const { t } = useTranslation();
  const ensureOperationOpen = useOperationGuard();
  return (
    <View className="px-5 pt-6">
      <Text className="text-xl font-black text-slate-900 tracking-tight dark:text-slate-100">
        {t('Book a service')}
      </Text>
      <Text className="text-xs font-medium text-slate-500 mt-1 mb-3 dark:text-slate-400">
        {t('Choose what your laundry needs')}
      </Text>

      <View ref={servicesRef} collapsable={false} className="flex-row flex-wrap gap-3">
        {services.map((service) => (
          <TouchableOpacity
            key={service.id}
            onPress={() => {
              if (ensureOperationOpen()) service.onPress();
            }}
            activeOpacity={0.84}
            style={themeStyle([styles.serviceCard, shadows.card])}
          >
            <View
              style={themeStyle([styles.serviceIcon, { backgroundColor: service.backgroundColor }])}
            >
              <Feather name={service.icon} size={16} color={themeColor(service.color)} />
            </View>
            <Text className="text-xs font-extrabold text-slate-900 mt-2.5 dark:text-slate-100">
              {service.label}
            </Text>
            <Text className="text-[11px] font-bold text-cyan-700 mt-1 dark:text-cyan-400">
              {service.price}
            </Text>
            <Feather
              name="arrow-up-right"
              size={13}
              color={themeColor('#94A3B8')}
              style={themeStyle(styles.serviceArrow)}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
});
