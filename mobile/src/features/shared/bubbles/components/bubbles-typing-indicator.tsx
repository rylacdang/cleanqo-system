import React, { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { Image } from 'expo-image';

const MASCOT_IMAGE = require('../../../../../assets/images/mascots/frontal-standing-post.avif');

export const BubblesTypingIndicator = React.memo(function BubblesTypingIndicator() {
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
    <View className="my-1.5 flex-row justify-start px-4">
      <View className="mr-2 h-8 w-8 items-center justify-center rounded-full bg-[#01B5E5]/10 border border-[#01B5E5]/20 self-end mb-1">
        <Image source={MASCOT_IMAGE} style={{ width: 20, height: 20 }} contentFit="contain" />
      </View>

      <View className="flex-row items-center rounded-2xl rounded-tl-xs border border-slate-200/90 bg-slate-50 px-4 py-3 shadow-xs">
        <Text className="mr-2.5 text-xs font-semibold text-slate-500">Bubbles is thinking</Text>
        <View className="flex-row items-center gap-1">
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
