import React, { useEffect, useState } from 'react';
import { Animated, Easing, Text } from 'react-native';

interface BubblesStreamTextProps {
  text: string;
  color: string;
  animate: boolean;
}

const ArrivingWord = React.memo(function ArrivingWord({
  text,
  color,
}: Omit<BubblesStreamTextProps, 'animate'>) {
  const [reveal] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(reveal, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.quad),
      // Animate text color so nested Android text spans fade without changing layout.
      useNativeDriver: false,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [reveal]);

  return (
    <Animated.Text
      style={{
        color: reveal.interpolate({
          inputRange: [0, 1],
          outputRange: ['transparent', color],
        }),
      }}
    >
      {text}
    </Animated.Text>
  );
});

/** Stable word positions keep earlier text visible as the stream extends its final word. */
export function BubblesStreamText({ text, color, animate }: BubblesStreamTextProps) {
  if (!animate) return <Text style={{ color }}>{text}</Text>;

  return (
    <>
      {(text.match(/\S+\s*|\s+/g) ?? []).map((word, index) => (
        <ArrivingWord key={index} text={word} color={color} />
      ))}
    </>
  );
}
