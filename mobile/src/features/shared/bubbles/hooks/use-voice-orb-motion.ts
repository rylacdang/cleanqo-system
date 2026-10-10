import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

export function useVoiceOrbMotion(active: boolean, reduceMotion: boolean) {
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active || reduceMotion) {
      pulse.setValue(0);

      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => animation.stop();
  }, [active, reduceMotion, pulse]);

  return pulse;
}
