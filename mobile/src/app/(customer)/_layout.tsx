import { Stack } from 'expo-router';

export default function CustomerLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
        contentStyle: { backgroundColor: '#F8FAFC' },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="bubbles"
        options={{ animation: 'slide_from_bottom', presentation: 'card' }}
      />
      <Stack.Screen name="laundry/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="laundry/receipt/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="chat/[id]" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}
