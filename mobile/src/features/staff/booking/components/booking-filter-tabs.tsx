import React from 'react';
import { useTranslation } from '@/localization';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { FILTER_TABS, QueueFilter } from '@/features/shared/booking';

export interface BookingFilterTabsProps {
  filter: QueueFilter;
  onSelectFilter: (filter: QueueFilter) => void;
  counts?: Record<QueueFilter, number>;
}

export const BookingFilterTabs = React.memo(function BookingFilterTabs({
  filter,
  onSelectFilter,
  counts,
}: BookingFilterTabsProps) {
  useTranslation();
  return (
    <View className="mt-4">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {FILTER_TABS.map(({ value, label }) => {
          const isActive = filter === value;
          const count = counts ? counts[value] : undefined;

          return (
            <TouchableOpacity
              key={value}
              onPress={() => onSelectFilter(value)}
              activeOpacity={0.8}
              className={`flex-row items-center rounded-full border px-3.5 py-2 ${
                isActive ? 'border-slate-900 bg-slate-900' : 'border-slate-200 bg-white'
              }`}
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
                color={
                  isActive
                    ? '#FFFFFF'
                    : value === 'completed'
                      ? '#10B981'
                      : value === 'unassigned'
                        ? '#F59E0B'
                        : value === 'mine'
                          ? '#01B5E5'
                          : '#64748B'
                }
              />
              <Text
                className={`ml-1.5 text-xs font-extrabold ${
                  isActive ? 'text-white' : 'text-slate-600'
                }`}
              >
                {label}
              </Text>
              {typeof count === 'number' ? (
                <View
                  className={`ml-1.5 rounded-full px-1.5 py-0.2 ${
                    isActive ? 'bg-white/20' : 'bg-slate-100'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-black ${
                      isActive ? 'text-white' : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
});
