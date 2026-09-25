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
    <View className="my-2 flex-row items-center justify-start px-4">
      {/* Bot Mascot Avatar on Left matching BubblesBubble */}
      <View className="mr-2.5 h-11 w-11 items-center justify-center rounded-full bg-[#E0F7FC] border border-[#01B5E5]/25 shadow-2xs overflow-hidden">
        <Image
          source={MASCOT_IMAGE}
          style={{ width: 44, height: 44, transform: [{ scale: 1.15 }] }}
          contentFit="contain"
        />
      </View>

      {/* Spacious Thinking Bubble with generous padding */}
      <View
        className="flex-row items-center rounded-2xl border border-slate-100 bg-white shadow-xs"
        style={{
          paddingHorizontal: 18,
          paddingVertical: 11,
        }}
      >
        <Text className="mr-3 text-xs font-medium text-slate-600">Bubbles is thinking</Text>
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
