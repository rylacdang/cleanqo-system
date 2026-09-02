import '../global.css';

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { authService } from '@/services/auth';

export default function RootLayout() {
  useEffect(() => {
    authService.restoreSession();
  }, []);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#FFFFFF' },
      }}
    />
  );
}
