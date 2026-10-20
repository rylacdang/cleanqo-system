import { themeStyle, themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { shadows } from '@/constants/shadows';
import { Booking } from '@/types/booking';
import { getInterruptedCycle } from '../utils/machines';

interface BookingStageStepperProps {
  booking: Booking;
  className?: string;
}

interface StepItem {
  step: number;
  key: string;
  label: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
}

function getStepsForBooking(
  booking: Booking,
  t: ReturnType<typeof useTranslation>['t'],
): StepItem[] {
  if (booking.service_mode === 'self_service') {
    const steps: Omit<StepItem, 'step'>[] = [
      {
        key: 'pending',
        label:
          booking.intake_status === 'awaiting_intake'
            ? t('Awaiting weighing')
            : booking.slot_status === 'queued_waiting'
              ? t('Waiting for Machines')
              : t('Ready to Start'),
        description:
          booking.intake_status === 'awaiting_intake'
            ? t('Staff will confirm the total after weighing.')
            : t('Start your first cycle once its machine is assigned'),
        icon: 'clipboard',
      },
    ];

    if (booking.service_type !== 'dry') {
      steps.push({
        key: 'washing',
        label: t('Washing Cycle'),
        description: t('Load your laundry into the washer and start washing'),
        icon: 'refresh-cw',
      });
    }

    if (booking.service_type !== 'wash') {
      steps.push({
        key: 'drying',
        label: t('Drying Cycle'),
        description: t('Load your laundry into the dryer and start drying'),
        icon: 'wind',
      });
    }

    if (booking.service_type === 'wash_and_dry_and_fold') {
      steps.push({
        key: 'folding',
        label: t('Folding'),
        description: t('Unload the dryer and fold your clean laundry'),
        icon: 'layers',
      });
    }

    steps.push(
      {
        key: 'ready_for_pickup',
        label: t('Laundry Ready'),
        description: t('Collect your clean laundry to finish the session'),
        icon: 'package',
      },
      {
        key: 'completed',
        label: t('Session Finished'),
        description: t('Self-service laundry cycle finished and machine freed'),
        icon: 'check-circle',
      },
    );

    return steps.map((step, index) => ({ ...step, step: index + 1 }));
  }

  // Drop-off steps tailored to service_type:
  switch (booking.service_type) {
    case 'wash':
      return [
        {
          step: 1,
          key: 'pending',
          label:
            booking.intake_status === 'awaiting_intake'
              ? t('Awaiting weighing')
              : t('Intake Recorded'),
          description: t('Order registered and queued for staff intake'),
          icon: 'clipboard',
        },
        {
          step: 2,
          key: 'assigned',
          label: booking.intake_confirmed_at ? t('Laundry received') : t('Staff Claimed'),
          description: t('Claimed by staff & queued for washer'),
          icon: 'user-check',
        },
        {
          step: 3,
          key: 'washing',
          label: t('Washing Cycle'),
          get description() {
            return t('Active wash cycle in washer bay (~37 mins)');
          },
          icon: 'refresh-cw',
        },
        {
          step: 4,
          key: 'ready_for_pickup',
          label: t('Ready for Pickup'),
          description: t('Washed and packaged at pickup counter'),
          icon: 'package',
        },
        {
          step: 5,
          key: 'completed',
          label: t('Completed & Handed Over'),
          description: t('Payment finalized and laundry released'),
          icon: 'check-circle',
        },
      ];

    case 'dry':
      return [
        {
          step: 1,
          key: 'pending',
          label:
            booking.intake_status === 'awaiting_intake'
              ? t('Awaiting weighing')
              : t('Intake Recorded'),
          description: t('Order registered and queued for staff intake'),
          icon: 'clipboard',
        },
        {
          step: 2,
          key: 'assigned',
          label: booking.intake_confirmed_at ? t('Laundry received') : t('Staff Claimed'),
          description: t('Claimed by staff & queued for dryer'),
          icon: 'user-check',
        },
        {
          step: 3,
          key: 'drying',
          get label() {
            return t('Tumble Drying Cycle');
          },
          get description() {
            return t('Active tumble drying in dryer bay (~40 mins)');
          },
          icon: 'wind',
        },
        {
          step: 4,
          key: 'ready_for_pickup',
          label: t('Ready for Pickup'),
          description: t('Dried and packaged at pickup counter'),
          icon: 'package',
        },
        {
          step: 5,
          key: 'completed',
          label: t('Completed & Handed Over'),
          description: t('Payment finalized and laundry released'),
          icon: 'check-circle',
        },
      ];

    case 'wash_and_dry':
      return [
        {
          step: 1,
          key: 'pending',
          label:
            booking.intake_status === 'awaiting_intake'
              ? t('Awaiting weighing')
              : t('Intake Recorded'),
          description: t('Order registered and queued for staff intake'),
          icon: 'clipboard',
        },
        {
          step: 2,
          key: 'assigned',
          label: booking.intake_confirmed_at ? t('Laundry received') : t('Staff Claimed'),
          description: t('Claimed by staff & assigned to bay'),
          icon: 'user-check',
        },
        {
          step: 3,
          key: 'washing',
          label: t('Washing Cycle'),
          get description() {
            return t('Active wash cycle in washer bay (~37 mins)');
          },
          icon: 'refresh-cw',
        },
        {
          step: 4,
          key: 'drying',
          label: t('Drying Cycle'),
          get description() {
            return t('Tumble drying in dryer bay (~40 mins)');
          },
          icon: 'wind',
        },
        {
          step: 5,
          key: 'ready_for_pickup',
          label: t('Ready for Pickup'),
          description: t('Cleaned and placed on shelf for customer collection'),
          icon: 'package',
        },
        {
          step: 6,
          key: 'completed',
          label: t('Completed & Handed Over'),
          description: t('Payment finalized and laundry released'),
          icon: 'check-circle',
        },
      ];

    case 'wash_and_dry_and_fold':
    default:
      return [
        {
          step: 1,
          key: 'pending',
          label:
            booking.intake_status === 'awaiting_intake'
              ? t('Awaiting weighing')
              : t('Intake Recorded'),
          description: t('Order registered and queued for staff intake'),
          icon: 'clipboard',
        },
        {
          step: 2,
          key: 'assigned',
          label: booking.intake_confirmed_at ? t('Laundry received') : t('Staff Claimed'),
          description: t('Claimed by staff & assigned to bay'),
          icon: 'user-check',
        },
        {
          step: 3,
          key: 'washing',
          label: t('Washing Cycle'),
          get description() {
            return t('Active wash cycle in washer bay (~37 mins)');
          },
          icon: 'refresh-cw',
        },
        {
          step: 4,
          key: 'drying',
          label: t('Drying Cycle'),
          get description() {
            return t('Tumble drying in dryer bay (~40 mins)');
          },
          icon: 'wind',
        },
        {
          step: 5,
          key: 'folding',
          label: t('Folding & Packaging'),
          description: t('Staff folding, inspecting, and bagging garments'),
          icon: 'layers',
        },
        {
          step: 6,
          key: 'ready_for_pickup',
          label: t('Ready for Pickup'),
          description: t('Folded & packaged at the pickup counter'),
          icon: 'package',
        },
        {
          step: 7,
          key: 'completed',
          label: t('Completed & Handed Over'),
          description: t('Payment finalized and laundry released'),
          icon: 'check-circle',
        },
      ];
  }
}

export const BookingStageStepper = React.memo(function BookingStageStepper({
  booking,
  className,
}: BookingStageStepperProps) {
  useTheme();
  const { t } = useTranslation();
  const steps = useMemo(() => getStepsForBooking(booking, t), [booking, t]);
  const isCancelled = booking.status === 'cancelled';
  const isCompleted = booking.status === 'completed';
  const interruptedCycle = getInterruptedCycle(booking);
  const interruptionMessage = interruptedCycle
    ? interruptedCycle.readyToRestart
      ? t('Replacement {value1} is ready. Move the laundry and restart the cycle.', {
          value1: interruptedCycle.machine!.code,
        })
      : t('Waiting for a replacement machine. The current stage is not finished.')
    : null;

  const currentStepIndex = useMemo(() => {
    if (isCancelled) return -1;
    const directIdx = steps.findIndex((s: StepItem) => s.key === booking.status);
    if (directIdx !== -1) return directIdx;

    if (booking.status === 'in_progress') {
      const washIdx = steps.findIndex((s: StepItem) => s.key === 'washing');
      if (washIdx !== -1) return washIdx;
      const dryIdx = steps.findIndex((s: StepItem) => s.key === 'drying');
      if (dryIdx !== -1) return dryIdx;
    }
    return 0;
  }, [steps, booking.status, isCancelled]);

  // Pulsing halo animation for active step (Grab / Foodpanda style)
  const pulse = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.6);

  // Smooth rotation for active cycle stages
  const spin = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.4, { duration: 1100, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 900, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      true,
    );

    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 1100, easing: Easing.out(Easing.quad) }),
        withTiming(0.6, { duration: 900, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      true,
    );

    spin.value = withRepeat(withTiming(360, { duration: 3500, easing: Easing.linear }), -1, false);
  }, [pulse, pulseOpacity, spin]);

  const haloAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: pulseOpacity.value,
  }));

  const spinAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const dotAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 0.6 + pulseOpacity.value * 0.4,
  }));

  return (
    <View
      className={
        className ??
        'mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100 dark:bg-slate-900 dark:border-slate-800'
      }
      style={themeStyle(shadows.card)}
    >
      {/* Header bar with Live pulse badge */}
      <View className="flex-row items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
        <View>
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-slate-400 dark:text-slate-400">
            {booking.service_mode === 'self_service'
              ? t('Self-Service Tracking')
              : t('Lifecycle Progression')}
          </Text>
          <Text className="mt-0.5 text-base font-black text-slate-900 dark:text-slate-100">
            {t('Laundry Stage Tracking')}
          </Text>
        </View>

        {!isCancelled && (
          <View
            className={`flex-row items-center rounded-full px-2.5 py-1 border ${
              isCompleted
                ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800'
                : 'bg-primary/10 border-primary/25'
            }`}
          >
            {!isCompleted ? (
              <Animated.View style={themeStyle([styles.liveDot, dotAnimatedStyle])} />
            ) : (
              <View className="h-2 w-2 rounded-full bg-emerald-500 mr-1.5" />
            )}
            <Text
              className={`text-[10px] font-black uppercase tracking-wider ${
                isCompleted ? 'text-emerald-700 dark:text-emerald-400' : 'text-primary'
              }`}
            >
              {isCompleted ? t('Finalized') : t('Live Tracking')}
            </Text>
          </View>
        )}
      </View>

      {/* Vertical Timeline Stepper */}
      {interruptionMessage ? (
        <View
          accessibilityRole="alert"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950"
        >
          <Text className="text-xs font-bold text-amber-900 dark:text-amber-300">
            {t('Cycle interrupted')}
          </Text>
          <Text className="mt-1 text-xs leading-4 text-amber-800 dark:text-amber-300">
            {interruptionMessage}
          </Text>
        </View>
      ) : null}
      <View className="mt-4">
        {steps.map((stepItem: StepItem, index: number) => {
          const isPast = (currentStepIndex > index || isCompleted) && !isCancelled;
          const isCurrent = currentStepIndex === index && !isCancelled && !isCompleted;
          const isLast = index === steps.length - 1;

          return (
            <View key={stepItem.key} className="flex-row items-start">
              {/* Left timeline spine */}
              <View className="items-center" style={{ width: 40 }}>
                {/* Node icon with halo if active */}
                <View className="relative h-10 w-10 items-center justify-center">
                  {isCurrent && (
                    <Animated.View style={themeStyle([styles.activeHalo, haloAnimatedStyle])} />
                  )}
                  <View
                    className={`h-8 w-8 items-center justify-center rounded-full ${
                      isPast
                        ? 'bg-emerald-500'
                        : isCurrent
                          ? 'bg-primary'
                          : 'bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:border-slate-700'
                    }`}
                  >
                    {isPast ? (
                      <Feather name="check" size={14} color={themeColor('#FFFFFF')} />
                    ) : isCurrent && interruptedCycle ? (
                      <Feather name="pause-circle" size={13} color={themeColor('#FFFFFF')} />
                    ) : isCurrent ? (
                      stepItem.key === 'in_progress' || stepItem.key === 'washing' ? (
                        <Animated.View style={themeStyle(spinAnimatedStyle)}>
                          <Feather name="refresh-cw" size={13} color={themeColor('#FFFFFF')} />
                        </Animated.View>
                      ) : stepItem.key === 'drying' ? (
                        <Animated.View style={themeStyle(spinAnimatedStyle)}>
                          <Feather name="wind" size={13} color={themeColor('#FFFFFF')} />
                        </Animated.View>
                      ) : (
                        <Feather name={stepItem.icon} size={13} color={themeColor('#FFFFFF')} />
                      )
                    ) : (
                      <Feather name={stepItem.icon} size={12} color={themeColor('#94A3B8')} />
                    )}
                  </View>
                </View>

                {/* Vertical connecting line to next step */}
                {!isLast && (
                  <View
                    className={`w-0.5 my-1 rounded-full ${
                      isPast
                        ? 'bg-emerald-500'
                        : isCurrent
                          ? 'bg-primary/40'
                          : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                    style={{ minHeight: 28 }}
                  />
                )}
              </View>

              {/* Step info content */}
              <View className="ml-3 flex-1 pb-4">
                <View className="flex-row items-center justify-between">
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                    className={`flex-1 text-sm font-black tracking-tight ${
                      isCurrent
                        ? 'text-primary'
                        : isPast
                          ? 'text-slate-800 dark:text-slate-200'
                          : 'text-slate-400 dark:text-slate-400'
                    }`}
                  >
                    {stepItem.label}
                  </Text>
                  {isPast && (
                    <Feather
                      name="check-circle"
                      size={13}
                      color={themeColor('#10B981')}
                      style={{ marginLeft: 6 }}
                    />
                  )}
                </View>

                <Text
                  className={`mt-0.5 text-xs leading-4 ${
                    isCurrent
                      ? 'text-slate-600 font-medium dark:text-slate-300'
                      : isPast
                        ? 'text-slate-500 dark:text-slate-400'
                        : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  {isCurrent && interruptedCycle
                    ? interruptedCycle.readyToRestart
                      ? t('Ready to restart')
                      : t('Waiting for Machine')
                    : stepItem.description}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#01B5E5',
    marginRight: 5,
  },
  activeHalo: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(1, 181, 229, 0.25)',
  },
});
