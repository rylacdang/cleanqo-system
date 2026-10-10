import { useCallback } from 'react';
import { Easing, useWindowDimensions, type Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function useTabSlideTransition() {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const sceneStyleInterpolator = useCallback(
    ({ current }: { current: { progress: Animated.Value } }) => ({
      sceneStyle: {
        // Keep pages opaque so Android elevation shadows do not fade through each other.
        opacity: 1,
        transform: [
          {
            translateX: current.progress.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: reduceMotion ? [0, 0, 0] : [-width, 0, width],
            }),
          },
        ],
      },
    }),
    [width, reduceMotion],
  );

  return {
    animation: reduceMotion ? ('none' as const) : ('shift' as const),
    sceneStyleInterpolator,
    sceneStyle: { backgroundColor: '#F4F6F9', overflow: 'hidden' as const },
    transitionSpec: {
      animation: 'timing' as const,
      config: { duration: reduceMotion ? 0 : 220, easing: Easing.out(Easing.cubic) },
    },
  };
}
