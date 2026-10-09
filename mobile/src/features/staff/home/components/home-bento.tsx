import { themeStyle, themeColor, useTheme } from '@/theme';
import { useOperationGuard } from '@/hooks/use-operation-guard';
import { formatMeasuredLoads } from '@/features/shared/booking/utils/intake-display';
import { useTranslation } from '@/localization';
import { getServiceTypeLabel } from '@/localization/labels';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Booking } from '@/types/booking';
import { staffHomeStyles as styles } from './home-styles';

interface StaffHomeBentoProps {
  nextUp: Booking | null;
  nextUpLabel: string;
  nextUpBay: string;
  nextUpWhen: string;
  customerInitials: string;
  onNextUpPress: () => void;
  totalBays: number;
  availableBays: number;
  runningBays: number;
  completedBays: number;
  washersRunning?: number;
  dryersRunning?: number;
  onAvailabilityPress: () => void;
  onIntakePress: () => void;
  onStartPress: () => void;
  onReleasePress: () => void;
}

export const StaffHomeBento = React.memo(function StaffHomeBento({
  nextUp,
  nextUpLabel,
  nextUpBay,
  nextUpWhen,
  customerInitials,
  onNextUpPress,
  totalBays,
  availableBays,
  runningBays,
  completedBays,
  onAvailabilityPress,
  onIntakePress,
  onStartPress,
  onReleasePress,
}: StaffHomeBentoProps) {
  useTheme();
  const { t } = useTranslation();
  const ensureOperationOpen = useOperationGuard();
  return (
    <View className="px-5 pt-1.5">
      <View className="flex-row gap-3">
        {/* Left column: next-up ticket card (live) */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={onNextUpPress}
          style={themeStyle(styles.leftBentoCard)}
        >
          <View style={themeStyle(styles.badgePillMint)}>
            <Text style={themeStyle(styles.badgePillMintText)}>{nextUpLabel}</Text>
          </View>

          <View className="mt-3.5">
            {nextUp ? (
              <>
                <Text className="text-lg font-black text-teal-950 leading-tight" numberOfLines={2}>
                  {getServiceTypeLabel(nextUp.service_type, nextUp.service_type_label)}
                </Text>
                <Text className="text-xs font-semibold text-teal-800/80 mt-2" numberOfLines={1}>
                  {nextUpWhen}
                </Text>
                <Text className="text-xs font-semibold text-teal-800/80 mt-0.5" numberOfLines={1}>
                  {formatMeasuredLoads(nextUp)}
                </Text>
                <Text className="text-xs font-bold text-teal-950 mt-1" numberOfLines={1}>
                  {nextUpBay}
                </Text>
              </>
            ) : (
              <>
                <Text className="text-lg font-black text-teal-950 leading-tight">
                  {t('Queue is')}
                  {'\n'}
                  {t('clear')}
                </Text>
                <Text className="text-xs font-semibold text-teal-800/80 mt-2">
                  {t('No active tickets right now.')}
                </Text>
                <Text className="text-xs font-bold text-teal-950 mt-1">
                  {t('Tap to open bookings')}
                </Text>
              </>
            )}
          </View>

          <View className="flex-row items-center gap-2.5 mt-5 pt-3 border-t border-teal-900/10">
            <View
              className="h-9 w-9 rounded-full bg-white items-center justify-center border border-teal-200 dark:bg-slate-900"
              style={themeStyle(shadows.compact)}
            >
              <Text className="text-xs font-black text-teal-800">{customerInitials}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-[10px] font-semibold text-teal-700">
                {nextUp ? nextUp.booking_code : t('Customer')}
              </Text>
              <Text className="text-xs font-black text-teal-950" numberOfLines={1}>
                {nextUp ? nextUp.customer_name : t('No one waiting')}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Right column: live availability + quick actions */}
        <View style={themeStyle(styles.rightColumnContainer)}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={onAvailabilityPress}
            style={themeStyle(styles.topRightBentoCard)}
          >
            <View className="flex-row items-center justify-between gap-2 mb-2">
              <View style={themeStyle([styles.badgePillCool, { flexShrink: 1, minWidth: 0 }])}>
                <Text style={themeStyle(styles.badgePillCoolText)} numberOfLines={1}>
                  {t('Machines')}
                </Text>
              </View>

              <View
                className="w-8 h-8 shrink-0 rounded-xl bg-sky-200/70 items-center justify-center dark:bg-sky-900/70"
                style={themeStyle(shadows.compact)}
              >
                <Feather name="disc" size={16} color={themeColor('#0284C7')} />
              </View>
            </View>

            <Text
              className="text-2xl font-black text-slate-900 dark:text-slate-100"
              numberOfLines={1}
            >
              {availableBays}
              <Text className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {' '}
                / {totalBays || 10}
              </Text>
            </Text>
            <Text className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t('Available')}
            </Text>
            <View className="mt-3 gap-1">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="shrink text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {t('Running')}
                </Text>
                <Text className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {runningBays}
                </Text>
              </View>
              <View className="flex-row items-center justify-between gap-2">
                <Text className="shrink text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {t('Finished')}
                </Text>
                <Text className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {completedBays}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Quick actions: intake / start cycle / release */}
          <View style={themeStyle(styles.bottomRightBentoCard)}>
            <TouchableOpacity
              accessibilityLabel={t('New walk-in booking')}
              onPress={() => {
                if (ensureOperationOpen()) onIntakePress();
              }}
              activeOpacity={0.7}
              style={themeStyle(styles.lavenderActionCircle)}
            >
              <Feather name="plus" size={18} color={themeColor('#6D28D9')} />
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityLabel={t('Start machine cycle')}
              onPress={() => {
                if (ensureOperationOpen()) onStartPress();
              }}
              activeOpacity={0.7}
              style={themeStyle(styles.lavenderActionCircle)}
            >
              <Feather name="play" size={17} color={themeColor('#6D28D9')} />
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityLabel={t('Packaging and customer handover')}
              onPress={() => {
                if (ensureOperationOpen()) onReleasePress();
              }}
              activeOpacity={0.7}
              style={themeStyle(styles.lavenderActionCircle)}
            >
              <Feather name="package" size={17} color={themeColor('#6D28D9')} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
});
