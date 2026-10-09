import { themeColor, useTheme } from '@/theme';
import { t, useTranslation } from '@/localization';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { MachineFilter } from '@/types/machine';

export interface MachineFilterTabsProps {
  filter: MachineFilter;
  onSelectFilter: (filter: MachineFilter) => void;
  counts?: {
    all: number;
    washers?: number;
    dryers?: number;
    running: number;
    paused?: number;
    reserved?: number;
    available: number;
    completed: number;
    issues: number;
  };
}

const TABS: {
  value: MachineFilter;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  activeColor: string;
}[] = [
  {
    value: 'all',
    get label() {
      return t('All Units');
    },
    icon: 'grid',
    activeColor: '#01B5E5',
  },
  {
    value: 'washers',
    get label() {
      return t('Washers');
    },
    icon: 'droplet',
    activeColor: '#0284C7',
  },
  {
    value: 'dryers',
    get label() {
      return t('Dryers');
    },
    icon: 'wind',
    activeColor: '#D97706',
  },
  {
    value: 'running',
    get label() {
      return t('In Cycle');
    },
    icon: 'play',
    activeColor: '#01B5E5',
  },
  {
    value: 'paused',
    get label() {
      return t('Paused');
    },
    icon: 'pause-circle',
    activeColor: '#EA580C',
  },
  {
    value: 'available',
    get label() {
      return t('Available');
    },
    icon: 'check-circle',
    activeColor: '#10B981',
  },
  {
    value: 'completed',
    get label() {
      return t('Completed');
    },
    icon: 'check',
    activeColor: '#F59E0B',
  },
  {
    value: 'issues',
    get label() {
      return t('Issues');
    },
    icon: 'alert-triangle',
    activeColor: '#EF4444',
  },
];

export const MachineFilterTabs = React.memo(function MachineFilterTabs({
  filter,
  onSelectFilter,
  counts,
}: MachineFilterTabsProps) {
  useTheme();
  useTranslation();
  return (
    <View className="mt-4">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {TABS.map(({ value, label, icon }) => {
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
              <Feather
                name={icon}
                size={12}
                color={themeColor(
                  isActive
                    ? '#FFFFFF'
                    : value === 'available'
                      ? '#10B981'
                      : value === 'running'
                        ? '#01B5E5'
                        : value === 'washers'
                          ? '#0284C7'
                          : value === 'dryers'
                            ? '#D97706'
                            : value === 'completed'
                              ? '#F59E0B'
                              : value === 'issues'
                                ? '#EF4444'
                                : '#64748B',
                )}
              />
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
