import { useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { BubblesResponseHeader } from './bubbles-response-header';

export const BubblesTypingIndicator = React.memo(function BubblesTypingIndicator() {
  useTheme();
  const { t } = useTranslation();
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const createAnimation = (dot: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      );
    };

    const anim1 = createAnimation(dot1, 0);
    const anim2 = createAnimation(dot2, 200);
    const anim3 = createAnimation(dot3, 400);

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View className="mt-1 mb-0 px-4">
      <BubblesResponseHeader />

      <View className="flex-row items-center px-4 pt-1 pb-0">
        <Text className="mr-3 text-xs font-medium text-slate-600 dark:text-slate-300">
          {t('Bubbles is thinking')}
        </Text>
        <View className="flex-row items-center" style={{ gap: 4 }}>
          <Animated.View
            style={{ opacity: dot1 }}
            className="h-1.5 w-1.5 rounded-full bg-[#01B5E5]"
          />
          <Animated.View
            style={{ opacity: dot2 }}
            className="h-1.5 w-1.5 rounded-full bg-[#01B5E5]"
          />
          <Animated.View
            style={{ opacity: dot3 }}
            className="h-1.5 w-1.5 rounded-full bg-[#01B5E5]"
          />
        </View>
      </View>
    </View>
  );
});
