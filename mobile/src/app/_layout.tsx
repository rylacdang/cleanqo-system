import '../global.css';

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { configureReanimatedLogger } from 'react-native-reanimated';
import { Toaster } from '@/components/ui/sonner';
import { authService } from '@/services/auth';

// Sonner's animation worklets trigger strict-mode notices during parent rerenders.
// Keep warning/error logs enabled while disabling only strict shared-value checks.
configureReanimatedLogger({ strict: false });

export default function RootLayout() {
  useEffect(() => {
    authService.restoreSession();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#FFFFFF' },
        }}
      />
      <Toaster position="top-center" richColors />
    </GestureHandlerRootView>
  );
}
