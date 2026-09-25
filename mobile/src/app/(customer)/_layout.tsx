import { Stack } from 'expo-router';

export default function CustomerLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#FFFFFF' },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="bubbles" options={{ animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
