import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function useWelcomeTransition(pageCount: number) {
  const reduceMotion = useReducedMotion();
  const [pageIndex, setPageIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [progress] = useState(() => ({
    page: new Animated.Value(1),
    offset: new Animated.Value(0),
    text: new Animated.Value(1),
    image: new Animated.Value(1),
  }));
  const directionRef = useRef(1);
  const transitioningRef = useRef(false);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    progress.page.setValue(reduceMotion ? 1 : 0);
    progress.offset.setValue(reduceMotion ? 0 : directionRef.current * 36);
    progress.text.setValue(reduceMotion ? 1 : 0);
    progress.image.setValue(reduceMotion ? 1 : 0);
    transitioningRef.current = !reduceMotion;

    if (reduceMotion) return;

    const timing = (value: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(value, {
        toValue,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
        isInteraction: false,
      });

    const animation = Animated.parallel([
      timing(progress.page, 1, 280),
      timing(progress.offset, 0, 460),
      Animated.stagger(75, [timing(progress.text, 1, 340), timing(progress.image, 1, 420)]),
    ]);

    animationRef.current = animation;
    animation.start(({ finished }) => {
      if (!finished) return;

      transitioningRef.current = false;
      setIsTransitioning(false);
    });

    return () => animationRef.current?.stop();
  }, [pageIndex, reduceMotion, progress]);

  const changePage = (index: number) => {
    if (index === pageIndex || index < 0 || index >= pageCount || transitioningRef.current) return;

    directionRef.current = index > pageIndex ? 1 : -1;

    if (reduceMotion) {
      setPageIndex(index);

      return;
    }

    transitioningRef.current = true;
    setIsTransitioning(true);

    const animation = Animated.parallel([
      Animated.timing(progress.page, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(progress.offset, {
        toValue: directionRef.current * -24,
        duration: 170,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    animationRef.current = animation;
    animation.start(({ finished }) => {
      if (finished) setPageIndex(index);
    });
  };

  return {
    pageIndex,
    isTransitioning,
    changePage,
    pageStyle: {
      opacity: progress.page,
      transform: [{ translateX: progress.offset }],
    },
    textStyle: {
      opacity: progress.text,
      transform: [
        { translateY: progress.text.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
      ],
    },
    imageStyle: {
      opacity: progress.image,
      transform: [
        { translateY: progress.image.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
        { scale: progress.image.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
      ],
    },
  };
}
