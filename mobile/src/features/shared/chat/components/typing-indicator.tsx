import { useTheme } from '@/theme';
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Text, View } from 'react-native';
import { useTranslation } from '@/localization';
import { ChatUser } from '@/types/chat';

export function TypingIndicator({ participant }: { participant: ChatUser | null }) {
  useTheme();
  const { t } = useTranslation();
  const [reduceMotion, setReduceMotion] = useState(true);
  const [dots] = useState(() => [
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]);
  const name = participant?.name || t('User');
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const animations = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 160),
          Animated.timing(dot, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
            isInteraction: false,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
            isInteraction: false,
          }),
          Animated.delay(600 - index * 160),
        ]),
      ),
    );
    animations.forEach((animation) => animation.start());
    return () => {
      animations.forEach((animation) => animation.stop());
      dots.forEach((dot) => dot.setValue(0));
    };
  }, [dots, reduceMotion]);

  return (
    <View
      accessible
      accessibilityLabel={t('{value1} is typing', { value1: name })}
      accessibilityLiveRegion="polite"
      className="flex-row items-end px-4 py-2"
    >
      <View style={{ width: 36, marginRight: 8, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View className="h-8 w-8 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
          <Text className="text-[11px] font-black text-primary">{initials}</Text>
        </View>
      </View>
      <View
        className="h-10 flex-row items-center gap-1.5 rounded-[20px] bg-slate-200 px-4 dark:bg-slate-700"
        style={{ borderBottomLeftRadius: 5 }}
      >
        {dots.map((dot, index) => (
          <Animated.View
            key={index}
            className="h-2 w-2 rounded-full bg-slate-500"
            style={{
              opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
              transform: [
                { translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
              ],
            }}
          />
        ))}
      </View>
    </View>
  );
}
