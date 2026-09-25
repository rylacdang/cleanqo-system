import { Stack } from 'expo-router';

export default function StaffLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#FFFFFF' },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="bubbles" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="booking/[id]" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="chat/[id]" />
    </Stack>
  );
}
