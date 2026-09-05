import '../global.css';

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toaster } from '@/components/ui/sonner';
import { authService } from '@/services/auth';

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
