import { themeStyle, themeColor, useTheme } from '@/theme';
import React from 'react';
import { Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';

export interface MachineMetricCardProps {
  label: string;
  value: number;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  subLabel?: string;
}

export const MachineMetricCard = React.memo(function MachineMetricCard({
  label,
  value,
  icon,
  color,
  subLabel,
}: MachineMetricCardProps) {
  useTheme();
  return (
    <View
      className="flex-1 rounded-2xl border border-slate-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
      style={themeStyle(shadows.card)}
    >
      <View className="flex-row items-center justify-between">
        <Feather name={icon} size={16} color={themeColor(color)} />
        {subLabel ? (
          <Text className="text-[9px] font-bold text-slate-400 dark:text-slate-400">
            {subLabel}
          </Text>
        ) : null}
      </View>
      <Text className="mt-2 text-2xl font-black text-slate-900 dark:text-slate-100">{value}</Text>
      <Text className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-400">
        {label}
      </Text>
    </View>
  );
});
