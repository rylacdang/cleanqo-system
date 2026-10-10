import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing } from 'react-native';

export function useVoiceModalEntrance(visible: boolean, reduceMotion: boolean) {
  const [progress] = useState(() => ({
    header: new Animated.Value(reduceMotion ? 1 : 0),
    content: new Animated.Value(reduceMotion ? 1 : 0),
    controls: new Animated.Value(reduceMotion ? 1 : 0),
  }));

  useEffect(() => {
    if (!visible) return;

    const values = [progress.header, progress.content, progress.controls];

    values.forEach((value) => value.setValue(reduceMotion ? 1 : 0));

    if (reduceMotion) return;

    // Overlap with the shared modal slide instead of delaying voice interaction.
    const animation = Animated.stagger(
      75,
      values.map((value, index) =>
        Animated.timing(value, {
          toValue: 1,
          duration: index === 1 ? 520 : 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
          isInteraction: false,
        }),
      ),
    );

    animation.start();

    return () => animation.stop();
  }, [visible, reduceMotion, progress]);

  return useMemo(
    () => ({
      headerStyle: {
        opacity: progress.header,
        transform: [
          { translateY: progress.header.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
        ],
      },
      contentStyle: {
        opacity: progress.content,
        transform: [
          {
            translateY: progress.content.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }),
          },
          { scale: progress.content.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) },
        ],
      },
      controlsStyle: {
        opacity: progress.controls,
        transform: [
          {
            translateY: progress.controls.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }),
          },
        ],
      },
    }),
    [progress],
  );
}
