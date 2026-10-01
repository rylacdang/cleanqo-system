import { Stack } from 'expo-router';

export default function StaffLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'none',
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
      <Stack.Screen name="booking/[id]" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="chat/[id]" />
    </Stack>
  );
}
