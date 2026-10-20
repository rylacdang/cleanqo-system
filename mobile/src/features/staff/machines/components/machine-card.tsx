import { themeStyle, themeColor, useTheme } from '@/theme';
import { useOperationGuard } from '@/hooks/use-operation-guard';
import { useOperationStore } from '@/store/use-operation-store';
import { getServiceTypeLabel } from '@/localization/labels';
import { useTranslation } from '@/localization';
import React, { useCallback } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { MachineItem } from '@/types/machine';
import { useMachineTimer } from '../hooks/use-machine-timer';

export interface MachineCardProps {
  machine: MachineItem;
  onAdjustStatus: (machine: MachineItem) => void;
  onQuickUnload: (machine: MachineItem) => void;
  onCycleFinished?: (machineId: number) => void;
  isMutating?: boolean;
}

export const MachineCard = React.memo(function MachineCard({
  machine,
  onAdjustStatus,
  onQuickUnload,
  onCycleFinished,
  isMutating = false,
}: MachineCardProps) {
  useTheme();
  const { t } = useTranslation();
  const operationClosed = useOperationStore((state) => state.status?.is_open !== true);
  const ensureOperationOpen = useOperationGuard();
  const hasCycleTimer = Boolean(
    machine.current_cycle?.started_at && machine.current_cycle?.ends_at,
  );
  const isActivelyRunning = machine.status === 'running' && !operationClosed && hasCycleTimer;

  const timer = useMachineTimer(
    machine.current_cycle?.started_at,
    machine.current_cycle?.ends_at,
    machine.current_cycle?.duration_minutes,
    isActivelyRunning,
    machine.current_cycle?.remaining_seconds,
    machine.current_cycle?.progress_percentage,
    () => onCycleFinished?.(machine.id),
  );

  const effectiveStatus =
    machine.status === 'running' && timer.isFinished ? 'completed' : machine.status;

  const isPaused =
    effectiveStatus === 'paused' || (effectiveStatus === 'running' && operationClosed);
  const isRunning = effectiveStatus === 'running' && !operationClosed;
  const isCompleted = effectiveStatus === 'completed';
  const isAvailable = effectiveStatus === 'available';
  const isMaintenance = effectiveStatus === 'maintenance';
  const isOutOfOrder = effectiveStatus === 'out_of_order';
  const isReserved = effectiveStatus === 'reserved';

  const isDryer = machine.type === 'dryer' || machine.code.startsWith('D');
  const bayNumber =
    machine.stack_bay ??
    (machine.name ? machine.name.match(/\d+/)?.[0] : null) ??
    machine.code.replace(/^[DW]-?0?/, '');

  const cycleMode = machine.current_cycle?.mode;
  const isWash =
    isRunning &&
    !isDryer &&
    (cycleMode === 'wash' || cycleMode === 'wash_and_dry' || cycleMode === 'wash_and_dry_and_fold');
  const isDry =
    isRunning &&
    (isDryer ||
      cycleMode === 'dry' ||
      cycleMode === 'wash_and_dry' ||
      cycleMode === 'wash_and_dry_and_fold');

  // Continuous spinning animation for active tumbling laundry garments
  const rotation = useSharedValue(0);

  useScreenFocusEffect(
    useCallback(() => {
      if (isRunning && hasCycleTimer) {
        rotation.value = withRepeat(
          withTiming(360, {
            duration: 2500,
            easing: Easing.linear,
          }),
          -1,
          false,
        );
      } else {
        cancelAnimation(rotation);
        rotation.value = 0;
      }
      return () => cancelAnimation(rotation);
    }, [isRunning, hasCycleTimer, rotation]),
  );

  const animatedDrumStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotate: `${rotation.value}deg` }],
    };
  });

  const getStatusBadge = () => {
    if (isPaused)
      return {
        bg: 'bg-orange-50 dark:bg-orange-950',
        text: 'text-orange-700 dark:text-orange-400',
        border: 'border-orange-200 dark:border-orange-800',
        dot: 'bg-orange-500',
        label: t('Paused'),
      };
    if (isRunning) {
      return {
        bg: 'bg-sky-500/10',
        text: 'text-sky-600 dark:text-sky-400',
        border: 'border-sky-500/25',
        dot: 'bg-sky-500',
        label: t('In Cycle'),
      };
    }
    if (isCompleted) {
      return {
        bg: 'bg-amber-500/10',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-500/25',
        dot: 'bg-amber-500',
        label: t('Completed'),
      };
    }
    if (isAvailable) {
      return {
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-500/25',
        dot: 'bg-emerald-500',
        label: t('Available'),
      };
    }
    if (isReserved) {
      return {
        bg: 'bg-blue-500/10',
        text: 'text-blue-600 dark:text-blue-400',
        border: 'border-blue-500/25',
        dot: 'bg-blue-500',
        label: t('Reserved'),
      };
    }
    if (isMaintenance) {
      return {
        bg: 'bg-purple-500/10',
        text: 'text-purple-600 dark:text-purple-400',
        border: 'border-purple-500/25',
        dot: 'bg-purple-500',
        label: t('Maintenance'),
      };
    }
    if (isOutOfOrder)
      return {
        bg: 'bg-rose-500/10',
        text: 'text-rose-600 dark:text-rose-400',
        border: 'border-rose-500/25',
        dot: 'bg-rose-500',
        label: t('Out of Order'),
      };
    return {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-300',
      border: 'border-slate-200 dark:border-slate-700',
      dot: 'bg-slate-400',
      label: machine.status_label,
    };
  };

  const badge = getStatusBadge();

  return (
    <View
      className={`rounded-3xl border bg-white p-3  dark:bg-slate-900 ${
        isRunning
          ? 'border-sky-300/80'
          : isCompleted
            ? 'border-amber-300/80'
            : isMaintenance
              ? 'border-purple-300/80'
              : isOutOfOrder
                ? 'border-rose-300/80'
                : 'border-slate-100 dark:border-slate-800'
      }`}
      style={themeStyle(shadows.card)}
    >
      {/* Top Header: Code & Type on Row 1, Bay info & Status on Row 2 */}
      <View>
        <View className="flex-row items-center justify-between">
          <View
            className={`h-6 items-center justify-center rounded-lg px-2 ${
              isDryer ? 'bg-amber-600' : 'bg-primary'
            }`}
          >
            <Text className="text-[10px] font-black tracking-wide text-white">{machine.code}</Text>
          </View>

          {isDryer ? (
            <View className="flex-row items-center rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5">
              <Feather name="wind" size={9} color={themeColor('#D97706')} />
              <Text className="ml-1 text-[8.5px] font-black text-amber-700 dark:text-amber-400">
                {t('Dryer')}
              </Text>
            </View>
          ) : (
            <View className="flex-row items-center rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5">
              <Feather name="droplet" size={9} color={themeColor('#0284C7')} />
              <Text className="ml-1 text-[8.5px] font-black text-sky-700 dark:text-sky-400">
                {t('Washer')}
              </Text>
            </View>
          )}
        </View>

        {/* Sub Header: Bay Info & Live Status Badge */}
        <View className="mt-2 flex-row items-center justify-between border-t border-slate-100 pt-1.5 dark:border-slate-800">
          <View className="flex-row items-center gap-1.5">
            <View className="rounded-md bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">
              <Text className="text-[9px] font-extrabold text-slate-600 dark:text-slate-300">
                {t('Bay')}
                {bayNumber}
              </Text>
            </View>
            <Text className="text-[8.5px] font-bold text-slate-400 dark:text-slate-400">
              {machine.capacity_formatted}
            </Text>
          </View>

          <View
            className={`flex-row items-center rounded-full border px-2 py-0.5 ${badge.bg} ${badge.border}`}
          >
            <View className={`mr-1 h-1.5 w-1.5 rounded-full ${badge.dot}`} />
            <Text className={`text-[8.5px] font-black uppercase tracking-wide ${badge.text}`}>
              {badge.label}
            </Text>
          </View>
        </View>
      </View>

      {/* 3D Physical Machine Body (Distinguished for Washer & Dryer) */}
      <View className="my-2.5 items-center justify-center">
        <View className="w-full rounded-2xl border-2 border-slate-200/90 bg-slate-100/90 p-2 dark:border-slate-700/90 dark:bg-slate-800/90">
          {/* Top Control Panel */}
          <View className="flex-row items-center justify-between rounded-xl border border-slate-200/70 bg-white px-1.5 py-1 dark:border-slate-700/70 dark:bg-slate-900">
            {/* Detergent Tray (Washer) or Lint Filter (Dryer) */}
            {isDryer ? (
              <View className="h-5 w-7 items-center justify-center rounded-md border border-amber-300 bg-amber-50 px-0.5 dark:bg-amber-950">
                <View className="h-0.5 w-full rounded-full bg-amber-400" />
                <Text className="mt-0.5 text-[5px] font-black text-amber-700 dark:text-amber-400">
                  {t('LINT')}
                </Text>
              </View>
            ) : (
              <View className="h-5 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 px-0.5 dark:border-slate-700 dark:bg-slate-800">
                <View className="h-0.5 w-full rounded-full bg-slate-300 dark:bg-slate-600" />
                <Text className="mt-0.5 text-[5px] font-black text-slate-400 dark:text-slate-400">
                  {t('TRAY')}
                </Text>
              </View>
            )}

            {/* Rotary Knob */}
            <View className="h-5 w-5 items-center justify-center rounded-full border border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-700">
              <View className="h-2.5 w-2.5 rounded-full bg-slate-100 dark:bg-slate-800" />
              <View
                className={`absolute top-0.5 h-1 w-1 rounded-full ${
                  isRunning ? (isDryer ? 'bg-amber-500' : 'bg-primary') : 'bg-slate-400'
                }`}
              />
            </View>

            {/* Digital LED Screen */}
            <View
              className={`h-5 min-w-[50px] items-center justify-center rounded-lg border bg-slate-900 px-1 ${
                isDryer ? 'border-amber-950' : 'border-sky-950'
              }`}
            >
              <Text
                className={`font-mono text-[8.5px] font-black tracking-widest ${
                  isDryer ? 'text-amber-400' : 'text-[#01B5E5]'
                }`}
              >
                {isRunning || isPaused
                  ? hasCycleTimer
                    ? timer.formattedTime
                    : '--:--'
                  : isCompleted
                    ? 'DONE'
                    : isMaintenance
                      ? 'MAINT'
                      : isOutOfOrder
                        ? 'ERR'
                        : isReserved
                          ? t('HOLD')
                          : t('READY')}
              </Text>
            </View>
          </View>

          {isPaused && (
            <Text className="my-1 text-center text-xs font-semibold text-orange-700 dark:text-orange-400">
              {t('Paused')} · {timer.formattedTime} · {timer.progressPercentage}%
            </Text>
          )}
          {/* Central Circular Drum & Glass Porthole Window */}
          <View className="my-2 items-center justify-center">
            {/* Chrome Bezel Outer Ring */}
            <View
              className={`h-24 w-24 items-center justify-center rounded-full border-[3px] ${
                isRunning
                  ? isDryer
                    ? 'border-amber-300 bg-amber-950/90'
                    : 'border-sky-300 bg-sky-950/90'
                  : isCompleted
                    ? 'border-amber-300 bg-amber-950/80'
                    : isAvailable
                      ? 'border-slate-300 bg-slate-900 dark:border-slate-700'
                      : isMaintenance
                        ? 'border-purple-300 bg-purple-950/90'
                        : isOutOfOrder
                          ? 'border-rose-300 bg-rose-950/90'
                          : 'border-blue-300 bg-blue-950/90'
              }`}
            >
              {/* Inner Drum Glass & Active Environment */}
              <View className="relative h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-slate-400/60 bg-slate-900 dark:border-slate-600/60">
                {/* Water Fluid Waves for Wash */}
                {isWash ? (
                  <View className="absolute inset-x-0 bottom-0 h-9 rounded-b-full bg-sky-500/60" />
                ) : null}

                {/* Heat glow for Dry */}
                {isDry ? <View className="absolute inset-0 rounded-full bg-amber-500/25" /> : null}

                {/* Swirling Tumbling Laundry Clothes when In Cycle */}
                {isRunning && hasCycleTimer ? (
                  <Animated.View
                    style={themeStyle(animatedDrumStyle)}
                    className="relative h-14 w-14 items-center justify-center"
                  >
                    {/* Laundry Garments */}
                    <View className="absolute -top-0.5 left-1 h-3.5 w-3.5 rounded-md bg-cyan-400" />
                    <View className="absolute top-2 right-1 h-3 w-3 rounded-full bg-rose-400" />
                    <View className="absolute -bottom-0.5 left-3 h-4 w-4 rounded-lg bg-indigo-500" />
                    <View className="absolute bottom-2 -left-0.5 h-3 w-3 rounded-full bg-white dark:bg-slate-900" />

                    {/* Central Spinner Fin */}
                    <View className="h-2.5 w-2.5 rounded-full border border-white/40 bg-slate-300/60 dark:bg-slate-600/60" />
                  </Animated.View>
                ) : isCompleted ? (
                  /* Completed: Clean folded items & sparkles */
                  <View className="items-center justify-center">
                    <View className="mb-1 flex-row items-center gap-0.5">
                      <View className="h-3.5 w-3.5 rounded-md bg-cyan-400" />
                      <View className="h-4 w-4 rounded-lg bg-indigo-500" />
                    </View>
                    <Feather name="check-circle" size={14} color={themeColor('#F59E0B')} />
                  </View>
                ) : isAvailable ? (
                  /* Available: Clean empty drum */
                  <View className="items-center justify-center opacity-70">
                    <View className="h-6 w-6 rounded-full border border-dashed border-slate-400 dark:border-slate-600" />
                    <Text className="mt-0.5 text-[6px] font-black tracking-wider text-slate-400 dark:text-slate-400">
                      {t('READY')}
                    </Text>
                  </View>
                ) : isReserved || isPaused || isRunning ? (
                  /* Reserved */
                  <View className="items-center justify-center">
                    <Feather name="clock" size={15} color={themeColor('#3B82F6')} />
                    <Text className="mt-0.5 text-[6.5px] font-black text-blue-400 uppercase">
                      {t('HOLD')}
                    </Text>
                  </View>
                ) : (
                  /* Maintenance / Out of Order Overlay */
                  <View className="items-center justify-center">
                    <Feather
                      name={isMaintenance ? 'tool' : 'alert-triangle'}
                      size={16}
                      color={themeColor(isMaintenance ? '#C084FC' : '#FB7185')}
                    />
                    <Text
                      className={`mt-0.5 text-[6px] font-black uppercase ${
                        isMaintenance ? 'text-purple-300' : 'text-rose-300'
                      }`}
                    >
                      {isMaintenance ? 'SERVICE' : 'ALERT'}
                    </Text>
                  </View>
                )}

                {/* Glass Door Diagonal Reflection */}
                <View className="pointer-events-none absolute inset-0 rounded-full border-t border-white/20" />

                {/* Chrome Door Handle */}
                <View className="absolute top-1/2 right-0.5 h-2 w-2 -translate-y-1/2 rounded-full border border-slate-400 bg-slate-200 dark:border-slate-600 dark:bg-slate-700" />
              </View>
            </View>
          </View>

          {/* Bottom Base / Service Filter Hatch */}
          <View className="flex-row items-center justify-between px-1">
            <Text className="text-[6.5px] font-extrabold text-slate-400 dark:text-slate-400">
              {isDryer ? t('Dryer 8KG') : t('Washer 8KG')}
            </Text>
            <View className="h-2 w-2 rounded-full border border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-700" />
          </View>
        </View>

        {/* Rubber Vibration Feet */}
        <View className="w-28 flex-row items-center justify-between px-2">
          <View className="h-1 w-2 rounded-b-xs bg-slate-600" />
          <View className="h-1 w-2 rounded-b-xs bg-slate-600" />
        </View>
      </View>

      {/* Cycle Meta Box (Equal Height across all cards) */}
      <View className="rounded-xl bg-slate-50 p-2 border border-slate-100 min-h-[58px] justify-between dark:bg-slate-950 dark:border-slate-800">
        {machine.current_cycle ? (
          <>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1 flex-1 pr-1">
                <Feather
                  name={
                    machine.current_cycle.mode === 'dry'
                      ? 'wind'
                      : machine.current_cycle.mode === 'wash'
                        ? 'droplet'
                        : 'zap'
                  }
                  size={10}
                  color={themeColor('#01B5E5')}
                />
                <Text
                  className="text-[9px] font-black text-slate-700 truncate dark:text-slate-200"
                  numberOfLines={1}
                >
                  {getServiceTypeLabel(
                    machine.current_cycle.mode,
                    machine.current_cycle.mode_label,
                  )}
                </Text>
              </View>
              <Text
                className={`text-[9.5px] font-black ${
                  isCompleted ? 'text-amber-600 dark:text-amber-400' : 'text-primary'
                }`}
              >
                {isPaused
                  ? t('Paused')
                  : isCompleted
                    ? t('Finished')
                    : !hasCycleTimer
                      ? t('Timer not started')
                      : timer.displayLabel}
              </Text>
            </View>

            {/* Progress Bar */}
            <View className="my-1 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <View
                className={`h-full rounded-full ${isCompleted ? 'bg-amber-500' : 'bg-primary'}`}
                style={{
                  width: `${isCompleted ? 100 : timer.progressPercentage}%`,
                }}
              />
            </View>

            {/* Customer / Ticket */}
            <Text
              className="text-[8px] font-bold text-slate-500 truncate dark:text-slate-400"
              numberOfLines={1}
            >
              {machine.current_customer_name || 'Walk-in'} •{' '}
              {machine.current_order_reference || 'In-store'}
            </Text>
          </>
        ) : isAvailable ? (
          <View className="items-center justify-center flex-1 py-1">
            <Text className="text-[9px] font-black text-emerald-600 dark:text-emerald-400">
              {t('Sanitized & Standby')}
            </Text>
            <Text className="text-[7.5px] font-semibold text-slate-400 dark:text-slate-400">
              {t('Ready for next load')}
            </Text>
          </View>
        ) : isReserved ? (
          <View className="items-center justify-center flex-1 py-1">
            <Text className="text-[9px] font-black text-blue-600 dark:text-blue-400">
              {t('Reserved Bay')}
            </Text>
            <Text className="text-[7.5px] font-semibold text-slate-400 dark:text-slate-400">
              {machine.current_customer_name || t('Booking Secured')}
            </Text>
          </View>
        ) : isRunning || isPaused || isCompleted ? (
          <View className="items-center justify-center flex-1 py-1">
            <Text className="text-[9px] font-black text-slate-600 dark:text-slate-300">
              {isPaused ? t('Paused') : isCompleted ? t('Finished') : t('Timer not started')}
            </Text>
            <Text className="text-[7.5px] font-semibold text-slate-400 dark:text-slate-400">
              {isCompleted
                ? t('Unload')
                : isPaused
                  ? t('Operation paused')
                  : t('Use Start Cycle for the assigned self-service booking.')}
            </Text>
          </View>
        ) : (
          <View className="items-center justify-center flex-1 py-1">
            <Text
              className={`text-[9px] font-black ${
                isMaintenance
                  ? 'text-purple-600 dark:text-purple-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {isMaintenance
                ? t('Under Maintenance')
                : isOutOfOrder
                  ? t('Out of Order')
                  : machine.status_label}
            </Text>
            <Text
              className="text-[7.5px] font-semibold text-slate-400 truncate max-w-full dark:text-slate-400"
              numberOfLines={1}
            >
              {machine.notes || t('Service logged')}
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View className="mt-2.5 gap-1.5">
        {isCompleted ? (
          <TouchableOpacity
            onPress={() => onQuickUnload(machine)}
            disabled={operationClosed || isMutating}
            activeOpacity={0.8}
            className="flex-row items-center justify-center rounded-xl bg-emerald-600 py-2"
          >
            <Feather name="check" size={11} color={themeColor('#FFFFFF')} />
            <Text className="ml-1 text-[10px] font-black text-white">{t('Unload')}</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          onPress={() => {
            if (ensureOperationOpen()) onAdjustStatus(machine);
          }}
          disabled={isMutating}
          activeOpacity={0.8}
          className={`flex-row items-center justify-center rounded-xl py-2 ${
            isCompleted
              ? 'border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
              : 'bg-slate-900'
          }`}
        >
          <Feather
            name="sliders"
            size={11}
            color={themeColor(isCompleted ? '#334155' : '#FFFFFF')}
          />
          <Text
            className={`ml-1 text-[10px] font-black ${
              isCompleted ? 'text-slate-800 dark:text-slate-200' : 'text-white'
            }`}
          >
            {t('Adjust Status')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});
