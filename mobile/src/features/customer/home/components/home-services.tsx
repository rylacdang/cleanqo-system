import { useOperationStore } from '@/store/use-operation-store';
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
  services: CustomerHomeService[];
}

export const CustomerHomeServices = React.memo(function CustomerHomeServices({
  services,
}: CustomerHomeServicesProps) {
  const { t } = useTranslation();
  const operationOpen = useOperationStore((state) => state.status?.is_open === true);
  return (
    <View className="px-5 pt-6">
      <Text className="text-xl font-black text-slate-900 tracking-tight">
        {t('Book a service')}
      </Text>
      <Text className="text-xs font-medium text-slate-500 mt-1 mb-3">
        {t('Choose what your laundry needs')}
      </Text>

      <View className="flex-row flex-wrap gap-3">
        {services.map((service) => (
          <TouchableOpacity
            key={service.id}
            disabled={!operationOpen}
            onPress={service.onPress}
            activeOpacity={0.84}
            style={[styles.serviceCard, shadows.card]}
          >
            <View style={[styles.serviceIcon, { backgroundColor: service.backgroundColor }]}>
              <Feather name={service.icon} size={16} color={service.color} />
            </View>
            <Text className="text-xs font-extrabold text-slate-900 mt-2.5">{service.label}</Text>
            <Text className="text-[11px] font-bold text-cyan-700 mt-1">{service.price}</Text>
            <Feather name="arrow-up-right" size={13} color="#94A3B8" style={styles.serviceArrow} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
});
