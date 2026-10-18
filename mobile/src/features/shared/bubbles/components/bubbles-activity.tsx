import Feather from '@expo/vector-icons/Feather';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useTranslation, type TranslationKey } from '@/localization';
import { themeColor, useTheme } from '@/theme';
import type { BubblesActivity as Activity, BubblesMessage } from '@/types/bubbles';

const labels: Record<Activity['task'], [TranslationKey, TranslationKey]> = {
  machines: ['Checking available machines...', 'Machine availability checked'],
  bookings: ['Checking bookings...', 'Bookings checked'],
  services: ['Checking services and prices...', 'Services and prices checked'],
  supplies: ['Checking supplies...', 'Supplies checked'],
  create_booking: ['Creating your booking...', 'Booking created'],
  booking_status: ['Updating booking status...', 'Booking status updated'],
  machine_status: ['Updating machine status...', 'Machine status updated'],
  operations: ['Updating shop operations...', 'Shop operations updated'],
  request: ['Processing your request...', 'Request processed'],
};

export function BubblesActivity({ message }: { message: BubblesMessage }) {
  useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const steps = message.activity ?? [];
  const running = message.status === 'streaming';
  const finished = !running;
  const needsAttention = steps.some((step) => step.status !== 'completed');

  if (!steps.length) {
    return running && !message.text ? (
      <View className="flex-row items-center gap-2 py-2" accessibilityLiveRegion="polite">
        <ActivityIndicator size="small" color={themeColor('#01B5E5')} animating={!reducedMotion} />
        <Text className="text-xs text-slate-500 dark:text-slate-400">
          {t('Preparing your reply...')}
        </Text>
      </View>
    ) : null;
  }

  return (
    <View className="mb-2">
      {finished ? (
        <Pressable
          onPress={() => setExpanded((value) => !value)}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={t('View activity')}
          className="min-h-11 flex-row items-center gap-2"
        >
          <Feather
            name={needsAttention ? 'info' : 'check-circle'}
            size={13}
            color={themeColor('#64748B')}
          />
          <Text className="text-xs text-slate-500 dark:text-slate-400">
            {t(needsAttention ? 'Activity · {count} steps' : 'Completed · {count} steps', {
              count: steps.length,
            })}
          </Text>
          <Feather
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={13}
            color={themeColor('#64748B')}
          />
        </Pressable>
      ) : null}
      {!finished || expanded ? (
        <View className="gap-2 border-l border-slate-200 pl-3 py-2 dark:border-slate-700">
          {steps.map((step) => {
            const label = labels[step.task] ?? labels.request;
            const text =
              step.status === 'completed'
                ? t(label[1])
                : step.status === 'awaiting_confirmation'
                  ? t('Waiting for your confirmation')
                  : step.status === 'failed'
                    ? t('Could not complete this step')
                    : step.status === 'interrupted'
                      ? t('Step interrupted')
                      : t(label[0]);
            return (
              <Animated.View
                key={step.id}
                entering={reducedMotion ? undefined : FadeIn.duration(180)}
                className="flex-row items-center gap-2"
              >
                {step.status === 'running' ? (
                  <ActivityIndicator
                    size="small"
                    color={themeColor('#01B5E5')}
                    animating={!reducedMotion}
                  />
                ) : (
                  <Feather
                    name={
                      step.status === 'completed'
                        ? 'check'
                        : step.status === 'awaiting_confirmation'
                          ? 'clock'
                          : 'alert-circle'
                    }
                    size={13}
                    color={themeColor(step.status === 'completed' ? '#01B5E5' : '#64748B')}
                  />
                )}
                <Text
                  className="flex-1 text-xs leading-5 text-slate-600 dark:text-slate-300"
                  accessibilityLiveRegion="polite"
                >
                  {text}
                </Text>
              </Animated.View>
            );
          })}
          {running && !steps.some((step) => step.status === 'running') ? (
            <View className="flex-row items-center gap-2" accessibilityLiveRegion="polite">
              <ActivityIndicator
                size="small"
                color={themeColor('#01B5E5')}
                animating={!reducedMotion}
              />
              <Text className="flex-1 text-xs text-slate-500 dark:text-slate-400">
                {t('Preparing your reply...')}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
