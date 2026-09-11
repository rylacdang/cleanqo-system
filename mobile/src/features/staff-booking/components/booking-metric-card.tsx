import React from 'react';
import { Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';

export interface BookingMetricCardProps {
  label: string;
  value: number;
  icon: keyof typeof Feather.glyphMap;
  color: string;
}

export const BookingMetricCard = React.memo(function BookingMetricCard({
  label,
  value,
  icon,
  color,
}: BookingMetricCardProps) {
  return (
    <View className="flex-1 rounded-2xl border border-slate-100 bg-white p-3" style={shadows.card}>
      <Feather name={icon} size={16} color={color} />
      <Text className="mt-2 text-2xl font-black text-slate-900">{value}</Text>
      <Text className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </Text>
    </View>
  );
});
