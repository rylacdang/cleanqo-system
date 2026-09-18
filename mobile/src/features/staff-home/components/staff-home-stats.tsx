import React from 'react';
import { Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { staffHomeStyles as styles } from './staff-home-styles';

export interface BayCapsule {
  id: string;
  label: string;
  count: string;
  sub: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  bgColor: string;
}

interface StaffHomeStatsProps {
  capsules: BayCapsule[];
  isLoading: boolean;
}

export const StaffHomeStats = React.memo(function StaffHomeStats({
  capsules,
  isLoading,
}: StaffHomeStatsProps) {
  return (
    <View className="px-5 pt-4">
      <View className="flex-row gap-2.5">
        {capsules.map((bay) => (
          <View key={bay.id} style={styles.bayStatusCard}>
            <View
              className="h-8 w-8 rounded-xl items-center justify-center"
              style={{ backgroundColor: bay.bgColor }}
            >
              <Feather name={bay.icon} size={16} color={bay.color} />
            </View>

            <Text className="text-[19px] font-black text-slate-900 tracking-tight mt-3 mb-0.5">
              {isLoading ? '–' : bay.count}
            </Text>

            <Text className="text-xs font-semibold text-slate-400">{bay.label}</Text>
            <Text className="text-[10px] font-semibold text-slate-300">{bay.sub}</Text>
          </View>
        ))}
      </View>
    </View>
  );
});
