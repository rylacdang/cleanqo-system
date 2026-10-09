import { themeStyle, useTheme } from '@/theme';
import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

export default function CustomerLayout() {
  useTheme();
  const reduceMotion = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'slide_from_right',
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
        contentStyle: themeStyle({ backgroundColor: '#F8FAFC' }),
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="bubbles"
        options={{ animation: 'slide_from_bottom', presentation: 'card' }}
      />
      <Stack.Screen name="loyalty" />
      <Stack.Screen name="reviews" />
      <Stack.Screen name="laundry/[id]" />
      <Stack.Screen name="laundry/receipt/[id]" />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="messages" />
    </Stack>
  );
}
