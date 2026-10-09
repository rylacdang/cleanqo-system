import { useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React from 'react';
import { View } from 'react-native';
import { Skeleton, SkeletonCircle } from '@/components/ui/skeleton';

export function ProfileSkeleton() {
  useTheme();
  const { t } = useTranslation();
  return (
    <View accessibilityLabel={t('Loading profile')} accessibilityRole="progressbar">
      <View className="items-center mt-3 mb-6" style={{ gap: 12 }}>
        <SkeletonCircle size={96} />
        <Skeleton width={180} height={24} />
        <Skeleton width={150} height={12} />
      </View>
      <View className="px-5" style={{ gap: 14 }}>
        {[1, 3, 3, 1, 2].map((rows, index) => (
          <View
            key={index}
            className="bg-white rounded-[22px] border border-slate-100 overflow-hidden dark:bg-slate-900 dark:border-slate-800"
          >
            {Array.from({ length: rows }).map((_, row) => (
              <View
                key={row}
                className="flex-row items-center p-4 border-b border-slate-100 dark:border-slate-800"
              >
                <Skeleton width={22} height={22} rounded={6} />
                <View className="ml-3 flex-1" style={{ gap: 7 }}>
                  <Skeleton width="55%" height={14} />
                  <Skeleton width="75%" height={11} />
                </View>
              </View>
            ))}
          </View>
        ))}
        <Skeleton height={50} rounded={16} />
      </View>
    </View>
  );
}
