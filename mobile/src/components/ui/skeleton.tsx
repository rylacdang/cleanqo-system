import { themeStyle, useTheme } from '@/theme';
import React, { useEffect, useState } from 'react';
import { DimensionValue, StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/**
 * Neutral-gray skeleton loading system.
 *
 * Base blocks render in gray-100 with a `#E5E7EB` (gray-200) shimmer
 * sweep driven on the UI thread via react-native-reanimated. Skeletons are
 * for COLD loads only (no cached data) — silent background refreshes must
 * never swap content for skeletons.
 */

const SHIMMER_DURATION_MS = 1500;
const SWEEP_COLOR = '#E5E7EB';

function ShimmerSweep({ width }: { width: number }) {
  useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: SHIMMER_DURATION_MS, easing: Easing.linear }),
      -1,
      false,
    );
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, 1], [-width * 0.6, width * 1.1]) }],
  }));

  if (width <= 0) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={themeStyle([
        {
          position: 'absolute',
          top: 0,
          bottom: 0,
          width: width * 0.55,
          backgroundColor: SWEEP_COLOR,
          opacity: 0.45,
        },
        animatedStyle,
      ])}
    />
  );
}

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({ width = '100%', height = 14, rounded = 8, style }: SkeletonProps) {
  useTheme();
  const [measuredWidth, setMeasuredWidth] = useState(0);

  return (
    <View
      className="overflow-hidden bg-gray-100 dark:bg-slate-800"
      style={themeStyle([{ width, height, borderRadius: rounded }, style])}
      onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
    >
      <ShimmerSweep width={measuredWidth} />
    </View>
  );
}

export function SkeletonText({
  width = '100%',
  height = 12,
}: {
  width?: DimensionValue;
  height?: number;
}) {
  useTheme();
  return <Skeleton width={width} height={height} rounded={6} />;
}

export function SkeletonCircle({ size = 48 }: { size?: number }) {
  useTheme();
  return <Skeleton width={size} height={size} rounded={size / 2} />;
}

/** Three-up metric card row (matches BookingMetricCard / MachineMetricCard). */
export function MetricsSkeleton({ cards = 3 }: { cards?: number }) {
  useTheme();
  return (
    <View className="mx-5 mt-3 flex-row gap-2.5">
      {Array.from({ length: cards }).map((_, index) => (
        <View
          key={index}
          className="flex-1 items-center rounded-2xl border border-slate-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
        >
          <Skeleton width={36} height={36} rounded={12} />
          <View className="mt-2 w-full items-center" style={{ gap: 6 }}>
            <Skeleton width="60%" height={16} />
            <Skeleton width="80%" height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Generic card-row list (matches BookingCard rhythm). */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  useTheme();
  return (
    <View style={{ gap: 12 }}>
      {Array.from({ length: rows }).map((_, index) => (
        <View
          key={index}
          className="rounded-[22px] border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <View className="flex-row items-center">
            <SkeletonCircle size={44} />
            <View className="ml-3 flex-1" style={{ gap: 7 }}>
              <Skeleton width="70%" height={15} />
              <Skeleton width="45%" height={11} />
            </View>
            <Skeleton width={64} height={26} rounded={13} />
          </View>
          <View className="mt-3 flex-row" style={{ gap: 8 }}>
            <Skeleton width={72} height={24} rounded={12} />
            <Skeleton width={72} height={24} rounded={12} />
            <Skeleton width={72} height={24} rounded={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Two-column bay grid (matches the machines screen). */
export function MachineGridSkeleton({ cells = 6 }: { cells?: number }) {
  useTheme();
  return (
    <View className="flex-row flex-wrap justify-between" style={{ rowGap: 14 }}>
      {Array.from({ length: cells }).map((_, index) => (
        <View
          key={index}
          className="rounded-[22px] border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          style={{ width: '48.5%' }}
        >
          <View className="flex-row items-center justify-between">
            <Skeleton width={52} height={20} rounded={10} />
            <SkeletonCircle size={26} />
          </View>
          <View className="mt-3" style={{ gap: 7 }}>
            <Skeleton width="85%" height={15} />
            <Skeleton width="60%" height={11} />
          </View>
          <Skeleton width="100%" height={44} rounded={14} style={{ marginTop: 12 }} />
        </View>
      ))}
    </View>
  );
}

/** Hero + stepper + specs rhythm (matches booking / laundry detail screens). */
export function DetailSkeleton() {
  useTheme();
  return (
    <View className="px-5 pt-3" style={{ gap: 14 }}>
      <View className="rounded-[26px] border border-slate-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <View className="flex-row items-center">
          <SkeletonCircle size={52} />
          <View className="ml-3 flex-1" style={{ gap: 7 }}>
            <Skeleton width="65%" height={17} />
            <Skeleton width="40%" height={12} />
          </View>
        </View>
        <View className="mt-4 flex-row" style={{ gap: 8 }}>
          <Skeleton width="31%" height={54} rounded={16} />
          <Skeleton width="31%" height={54} rounded={16} />
          <Skeleton width="31%" height={54} rounded={16} />
        </View>
      </View>

      <View
        className="rounded-[26px] border border-slate-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        style={{ gap: 12 }}
      >
        {(['78%', '69%', '60%', '51%'] as const).map((lineWidth) => (
          <View key={lineWidth} className="flex-row items-center">
            <SkeletonCircle size={30} />
            <View className="ml-3 flex-1" style={{ gap: 6 }}>
              <Skeleton width={lineWidth} height={13} />
              <Skeleton width="35%" height={10} />
            </View>
          </View>
        ))}
      </View>

      <View
        className="rounded-[26px] border border-slate-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        style={{ gap: 10 }}
      >
        <Skeleton width="45%" height={15} />
        <Skeleton width="100%" height={11} />
        <Skeleton width="90%" height={11} />
        <Skeleton width="100%" height={11} />
      </View>
    </View>
  );
}

/** Keepsake receipt slip rhythm (matches the receipt screen). */
export function ReceiptSkeleton() {
  useTheme();
  return (
    <View className="px-5 pt-4">
      <View className="items-center rounded-[26px] border border-slate-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <SkeletonCircle size={60} />
        <View className="mt-3 items-center" style={{ gap: 7 }}>
          <Skeleton width={150} height={18} />
          <Skeleton width={110} height={12} />
        </View>
        <View className="mt-5 w-full" style={{ gap: 10 }}>
          {[0, 1, 2, 3].map((index) => (
            <View key={index} className="flex-row items-center justify-between">
              <Skeleton width="40%" height={12} />
              <Skeleton width="25%" height={12} />
            </View>
          ))}
        </View>
        <View className="mt-4 w-full border-t border-dashed border-slate-200 pt-4 dark:border-slate-700">
          <View className="flex-row items-center justify-between">
            <Skeleton width="35%" height={14} />
            <Skeleton width="30%" height={18} />
          </View>
        </View>
        <Skeleton width="100%" height={48} rounded={16} style={{ marginTop: 20 }} />
      </View>
    </View>
  );
}

/** Alternating message bubbles (matches chat detail screens). */
export function ChatSkeleton() {
  useTheme();
  return (
    <View className="flex-1 px-4 py-3" style={{ gap: 14 }}>
      <View className="flex-row items-end">
        <SkeletonCircle size={30} />
        <View className="ml-2" style={{ gap: 6 }}>
          <Skeleton width={210} height={38} rounded={16} />
          <Skeleton width={150} height={30} rounded={16} />
        </View>
      </View>
      <View className="items-end" style={{ gap: 6 }}>
        <Skeleton width={180} height={38} rounded={16} />
        <Skeleton width={120} height={30} rounded={16} />
      </View>
      <View className="flex-row items-end">
        <SkeletonCircle size={30} />
        <Skeleton width={190} height={38} rounded={16} style={{ marginLeft: 8 }} />
      </View>
      <View className="items-end">
        <Skeleton width={140} height={34} rounded={16} />
      </View>
    </View>
  );
}

/** Summary strip + timeline cards (matches the history screen). */
export function HistorySkeleton({ showSummary = true }: { showSummary?: boolean }) {
  useTheme();
  return (
    <View style={{ gap: 14 }}>
      {showSummary ? (
        <View className="mx-5 mt-3 flex-row items-center rounded-[26px] border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          {[0, 1, 2].map((index) => (
            <View key={index} className="flex-1 items-center" style={{ gap: 7 }}>
              <Skeleton width={40} height={40} rounded={14} />
              <Skeleton width="60%" height={15} />
              <Skeleton width="75%" height={10} />
            </View>
          ))}
        </View>
      ) : null}
      <View className={showSummary ? 'px-5' : undefined} style={{ gap: 12 }}>
        <Skeleton width="40%" height={16} />
        {[0, 1, 2].map((index) => (
          <View
            key={index}
            className="rounded-[22px] border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <View className="flex-row items-center justify-between">
              <Skeleton width="55%" height={15} />
              <Skeleton width={64} height={18} />
            </View>
            <View className="mt-3 flex-row items-center justify-between">
              <Skeleton width="35%" height={11} />
              <Skeleton width="25%" height={11} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Search + conversation rows (matches the messages inbox). */
export function InboxSkeleton({
  rows = 6,
  showSearch = true,
}: {
  rows?: number;
  showSearch?: boolean;
}) {
  useTheme();
  return (
    <View className="px-5" style={{ gap: 4 }}>
      {showSearch ? (
        <Skeleton width="100%" height={48} rounded={24} style={{ marginBottom: 12 }} />
      ) : null}
      {Array.from({ length: rows }).map((_, index) => (
        <View key={index} className="flex-row items-center py-2.5">
          <SkeletonCircle size={56} />
          <View className="ml-3 flex-1" style={{ gap: 7 }}>
            <View className="flex-row items-center justify-between">
              <Skeleton width="45%" height={15} />
              <Skeleton width={40} height={11} />
            </View>
            <Skeleton width="80%" height={13} />
          </View>
        </View>
      ))}
    </View>
  );
}
