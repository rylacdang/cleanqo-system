import React from 'react';
import { Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';
import { Booking } from '@/types/booking';
import { STATUS_CONFIG, STEPS } from '../constants/booking-detail';

interface BookingStageStepperProps {
  booking: Booking;
  className?: string;
}

export const BookingStageStepper = React.memo(function BookingStageStepper({
  booking,
  className,
}: BookingStageStepperProps) {
  const currentStatusConfig = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
  const currentStep = currentStatusConfig.step;

  return (
    <View
      className={className ?? 'mx-5 mt-4 rounded-[26px] bg-white p-5 border border-slate-100'}
      style={shadows.card}
    >
      <Text className="text-xs font-black uppercase tracking-[1.5px] text-slate-400">
        {booking.service_mode === 'self_service'
          ? 'Self-Service Tracking'
          : 'Lifecycle Progression'}
      </Text>
      <Text className="mt-1 text-base font-black text-slate-900">Laundry Stage Tracking</Text>

      <View className="mt-5 flex-row items-center justify-between">
        {(booking.service_mode === 'self_service'
          ? [
              { step: 1, key: 'pending', label: 'Booked' },
              { step: 3, key: 'in_progress', label: 'In Wash' },
              { step: 5, key: 'completed', label: 'Done' },
            ]
          : STEPS
        ).map((stepItem, index, array) => {
          const isPast = currentStep > stepItem.step;
          const isCurrent = currentStep === stepItem.step;

          return (
            <React.Fragment key={stepItem.key}>
              <View className="items-center">
                <View
                  className={`h-9 w-9 items-center justify-center rounded-full border-2 ${
                    isPast
                      ? 'bg-emerald-500 border-emerald-500'
                      : isCurrent
                        ? 'bg-primary border-primary'
                        : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  {isPast ? (
                    <Feather name="check" size={16} color="#FFFFFF" />
                  ) : (
                    <Text
                      className={`text-xs font-black ${
                        isCurrent ? 'text-white' : 'text-slate-400'
                      }`}
                    >
                      {stepItem.step}
                    </Text>
                  )}
                </View>
                <Text
                  className={`mt-1.5 text-[10px] font-bold ${
                    isCurrent
                      ? 'text-primary font-black'
                      : isPast
                        ? 'text-slate-700'
                        : 'text-slate-400'
                  }`}
                >
                  {stepItem.label}
                </Text>
              </View>

              {index < array.length - 1 && (
                <View
                  className={`h-0.5 flex-1 mx-1.5 -mt-4 ${
                    currentStep > stepItem.step ? 'bg-emerald-500' : 'bg-slate-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
});
