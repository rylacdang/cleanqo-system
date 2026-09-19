import React, { useEffect } from 'react';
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
import { STATUS_CONFIG } from '../constants/bookings';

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

const DROP_OFF_STEPS: StepItem[] = [
  {
    step: 1,
    key: 'pending',
    label: 'Intake Recorded',
    description: 'Order registered and queued for staff intake',
    icon: 'clipboard',
  },
  {
    step: 2,
    key: 'assigned',
    label: 'Staff Claimed',
    description: 'Claimed by workstation & assigned to washing bay',
    icon: 'user-check',
  },
  {
    step: 3,
    key: 'in_progress',
    label: 'Washing & Drying Cycle',
    description: 'Active laundry processing in the machine',
    icon: 'refresh-cw',
  },
  {
    step: 4,
    key: 'ready_for_pickup',
    label: 'Ready for Pickup',
    description: 'Folded and waiting on shelf for customer collection',
    icon: 'package',
  },
  {
    step: 5,
    key: 'completed',
    label: 'Completed & Handed Over',
    description: 'Payment finalized and laundry released',
    icon: 'check-circle',
  },
];

const SELF_SERVICE_STEPS: StepItem[] = [
  {
    step: 1,
    key: 'pending',
    label: 'Bay Reserved',
    description: 'Machine bay reserved by customer',
    icon: 'clipboard',
  },
  {
    step: 3,
    key: 'in_progress',
    label: 'DIY Cycle Running',
    description: 'Customer is running wash/dry cycle directly at station',
    icon: 'refresh-cw',
  },
  {
    step: 4,
    key: 'ready_for_pickup',
    label: 'Cycle Done (Awaiting Unload)',
    description: 'Machine cycle completed; drum awaiting unload to free bay',
    icon: 'package',
  },
  {
    step: 5,
    key: 'completed',
    label: 'Session Finished',
    description: 'Self-service laundry cycle finished and machine freed',
    icon: 'check-circle',
  },
];

export const BookingStageStepper = React.memo(function BookingStageStepper({
  booking,
  className,
}: BookingStageStepperProps) {
  const currentStatusConfig = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
  const currentStep = currentStatusConfig.step;
  const isCancelled = booking.status === 'cancelled';
  const isCompleted = booking.status === 'completed';

  // Pulsing halo animation for active step (Grab / Foodpanda style)
  const pulse = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.6);

  // Smooth rotation for washing cycle stage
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

  const steps = booking.service_mode === 'self_service' ? SELF_SERVICE_STEPS : DROP_OFF_STEPS;

  return (
    <View
      className={className ?? 'mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100'}
      style={shadows.card}
    >
      {/* Header bar with Live pulse badge */}
      <View className="flex-row items-center justify-between pb-3.5 border-b border-slate-100">
        <View>
          <Text className="text-[10px] font-black uppercase tracking-[1.5px] text-slate-400">
            {booking.service_mode === 'self_service'
              ? 'Self-Service Tracking'
              : 'Lifecycle Progression'}
          </Text>
          <Text className="mt-0.5 text-base font-black text-slate-900">Laundry Stage Tracking</Text>
        </View>

        {!isCancelled && (
          <View
            className={`flex-row items-center rounded-full px-2.5 py-1 border ${
              isCompleted ? 'bg-emerald-50 border-emerald-200' : 'bg-primary/10 border-primary/25'
            }`}
          >
            {!isCompleted ? (
              <Animated.View style={[styles.liveDot, dotAnimatedStyle]} />
            ) : (
              <View className="h-2 w-2 rounded-full bg-emerald-500 mr-1.5" />
            )}
            <Text
              className={`text-[10px] font-black uppercase tracking-wider ${
                isCompleted ? 'text-emerald-700' : 'text-primary'
              }`}
            >
              {isCompleted ? 'Finalized' : 'Live Tracking'}
            </Text>
          </View>
        )}
      </View>

      {/* Vertical Timeline Stepper */}
      <View className="mt-4">
        {steps.map((stepItem, index) => {
          const isPast = currentStep > stepItem.step && !isCancelled;
          const isCurrent = currentStep === stepItem.step && !isCancelled;
          const isLast = index === steps.length - 1;

          return (
            <View key={stepItem.key} className="flex-row items-start">
              {/* Left timeline spine */}
              <View className="items-center" style={{ width: 40 }}>
                {/* Node icon with halo if active */}
                <View className="relative h-10 w-10 items-center justify-center">
                  {isCurrent && <Animated.View style={[styles.activeHalo, haloAnimatedStyle]} />}
                  <View
                    className={`h-8 w-8 items-center justify-center rounded-full ${
                      isPast
                        ? 'bg-emerald-500'
                        : isCurrent
                          ? 'bg-primary'
                          : 'bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {isPast ? (
                      <Feather name="check" size={14} color="#FFFFFF" />
                    ) : isCurrent ? (
                      stepItem.key === 'in_progress' ? (
                        <Animated.View style={spinAnimatedStyle}>
                          <Feather name="refresh-cw" size={13} color="#FFFFFF" />
                        </Animated.View>
                      ) : (
                        <Feather name={stepItem.icon} size={13} color="#FFFFFF" />
                      )
                    ) : (
                      <Feather name={stepItem.icon} size={12} color="#94A3B8" />
                    )}
                  </View>
                </View>

                {/* Vertical connecting line to next step */}
                {!isLast && (
                  <View
                    className={`w-0.5 my-1 rounded-full ${
                      isPast ? 'bg-emerald-500' : isCurrent ? 'bg-primary/40' : 'bg-slate-200'
                    }`}
                    style={{ minHeight: 28 }}
                  />
                )}
              </View>

              {/* Step info content */}
              <View className="ml-3 flex-1 pb-4">
                <View className="flex-row items-center justify-between">
                  <Text
                    className={`text-sm font-black tracking-tight ${
                      isCurrent ? 'text-primary' : isPast ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    {stepItem.label}
                  </Text>
                  {isPast && <Feather name="check-circle" size={13} color="#10B981" />}
                </View>

                <Text
                  className={`mt-0.5 text-xs leading-4 ${
                    isCurrent
                      ? 'text-slate-600 font-medium'
                      : isPast
                        ? 'text-slate-500'
                        : 'text-slate-400'
                  }`}
                >
                  {stepItem.description}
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
