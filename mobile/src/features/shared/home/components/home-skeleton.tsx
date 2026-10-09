import { useTheme } from '@/theme';
import React from 'react';
import { View } from 'react-native';
import { Skeleton, SkeletonText } from '@/components/ui/skeleton';

export function HomeSkeleton({ role }: { role: 'customer' | 'staff' }) {
  useTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View className="px-5 pt-8">
        <Skeleton height={132} rounded={26} />
      </View>

      {role === 'staff' ? (
        <View className="px-5 pt-4 flex-row gap-2.5">
          {[0, 1, 2].map((index) => (
            <View key={index} className="flex-1 rounded-2xl bg-white p-3 dark:bg-slate-900">
              <Skeleton width={32} height={32} rounded={12} />
              <View className="mt-3 gap-2">
                <SkeletonText width="45%" height={22} />
                <SkeletonText width="80%" />
                <SkeletonText width="65%" height={10} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View className="px-5 pt-5">
          <Skeleton height={86} rounded={22} />
        </View>
      )}

      <View className="px-5 pt-6 gap-2">
        <SkeletonText width="45%" height={20} />
        <SkeletonText width="80%" />
        {role === 'staff' ? (
          <View className="mt-2 flex-row gap-3">
            <View className="flex-1">
              <Skeleton height={232} rounded={26} />
            </View>
            <View className="flex-1 gap-3">
              <Skeleton height={110} rounded={26} />
              <Skeleton height={110} rounded={26} />
            </View>
          </View>
        ) : (
          <View className="mt-2 flex-row flex-wrap gap-3">
            {[0, 1, 2, 3].map((index) => (
              <View key={index} style={{ width: '48%', flexGrow: 1 }}>
                <Skeleton height={116} rounded={22} />
              </View>
            ))}
          </View>
        )}
      </View>

      <View className="px-5 pt-6 gap-3">
        <SkeletonText width="40%" height={20} />
        <Skeleton height={90} rounded={22} />
      </View>
    </View>
  );
}
