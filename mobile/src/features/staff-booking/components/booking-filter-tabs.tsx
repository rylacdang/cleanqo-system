import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { FILTER_TABS, QueueFilter } from '@/features/shared-booking';

export interface BookingFilterTabsProps {
  filter: QueueFilter;
  onSelectFilter: (filter: QueueFilter) => void;
}

export const BookingFilterTabs = React.memo(function BookingFilterTabs({
  filter,
  onSelectFilter,
}: BookingFilterTabsProps) {
  return (
    <View className="mx-5 mt-5">
      <View className="flex-row items-center justify-between gap-1.5">
        {FILTER_TABS.map(({ value, label }) => (
          <TouchableOpacity
            key={value}
            onPress={() => onSelectFilter(value)}
            activeOpacity={0.8}
            className={`flex-1 flex-row items-center justify-center rounded-full border px-1 py-2.5 ${filter === value ? 'border-slate-900 bg-slate-900' : 'border-slate-200 bg-white'}`}
          >
            <Feather
              name={
                value === 'all'
                  ? 'layers'
                  : value === 'unassigned'
                    ? 'inbox'
                    : value === 'mine'
                      ? 'user-check'
                      : 'check-circle'
              }
              size={12}
              color={filter === value ? '#FFFFFF' : value === 'completed' ? '#10B981' : '#64748B'}
            />
            <Text
              className={`ml-1 text-[10px] font-extrabold ${
                filter === value ? 'text-white' : 'text-slate-500'
              }`}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
});
