import { themeColor, useTheme } from '@/theme';
import { t, useTranslation } from '@/localization';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';

export type CustomerBookingFilter = 'all' | 'in_progress' | 'ready' | 'pending' | 'completed';

export interface CustomerFilterTabItem {
  value: CustomerBookingFilter;
  label: string;
  icon: keyof typeof Feather.glyphMap;
}

export const CUSTOMER_FILTER_TABS: CustomerFilterTabItem[] = [
  {
    value: 'all',
    get label() {
      return t('All');
    },
    icon: 'layers',
  },
  {
    value: 'in_progress',
    get label() {
      return t('In Progress');
    },
    icon: 'refresh-cw',
  },
  {
    value: 'ready',
    get label() {
      return t('Ready');
    },
    icon: 'package',
  },
  {
    value: 'pending',
    get label() {
      return t('Pending');
    },
    icon: 'clock',
  },
  {
    value: 'completed',
    get label() {
      return t('Completed');
    },
    icon: 'check-circle',
  },
];

export interface BookingFilterTabsProps {
  filter: CustomerBookingFilter;
  onSelectFilter: (filter: CustomerBookingFilter) => void;
  counts?: Partial<Record<CustomerBookingFilter, number>>;
  tabs?: CustomerFilterTabItem[];
  className?: string;
}

export const BookingFilterTabs = React.memo(function BookingFilterTabs({
  filter,
  onSelectFilter,
  counts,
  tabs = CUSTOMER_FILTER_TABS,
  className,
}: BookingFilterTabsProps) {
  useTheme();
  useTranslation();
  const getIconColor = (value: CustomerBookingFilter, isActive: boolean) => {
    if (isActive) return '#FFFFFF';
    switch (value) {
      case 'in_progress':
        return '#0284C7';
      case 'ready':
        return '#7C3AED';
      case 'pending':
        return '#D97706';
      case 'completed':
        return '#059669';
      default:
        return '#64748B';
    }
  };

  return (
    <View className={className ?? 'mt-3'}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {tabs.map(({ value, label, icon }) => {
          const isActive = filter === value;
          const count = counts ? counts[value] : undefined;

          return (
            <TouchableOpacity
              key={value}
              onPress={() => onSelectFilter(value)}
              activeOpacity={0.8}
              className={`flex-row items-center rounded-full border px-3.5 py-2 ${
                isActive
                  ? 'border-slate-900 bg-slate-900 dark:border-slate-600'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <Feather name={icon} size={12} color={themeColor(getIconColor(value, isActive))} />
              <Text
                className={`ml-1.5 text-xs font-extrabold ${
                  isActive ? 'text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </Text>
              {typeof count === 'number' ? (
                <View
                  className={`ml-1.5 rounded-full px-1.5 py-0.2 ${
                    isActive ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-black ${
                      isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'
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
