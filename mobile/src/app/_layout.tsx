import '../global.css';

import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { useOperationSync } from '@/hooks/use-operation-sync';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { configureReanimatedLogger } from 'react-native-reanimated';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { Toaster } from '@/components/ui/sonner';
import { authService } from '@/services/auth';
import { LanguageSync } from '@/localization/language-sync';
import { useCustomerBookingNotifications } from '@/hooks/use-customer-booking-notifications';
import { useBookingSync } from '@/hooks/use-booking-sync';
import { ThemeSync } from '@/theme/theme-sync';
import { useTheme, themeStyle } from '@/theme';
import { StatusBar } from 'expo-status-bar';

// Prevent native splash screen from auto-hiding before auth session is resolved
SplashScreen.preventAutoHideAsync().catch(() => undefined);

// Sonner's animation worklets trigger strict-mode notices during parent rerenders.
// Keep warning/error logs enabled while disabling only strict shared-value checks.
configureReanimatedLogger({ strict: false });

export default function RootLayout() {
  const { resolved, colors } = useTheme();
  useOperationSync();
  useBookingSync();
  useCustomerBookingNotifications();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    authService.restoreSession().finally(() => {
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => SplashScreen.hideAsync().catch(() => undefined));
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <GestureHandlerRootView style={themeStyle({ flex: 1, backgroundColor: colors.background })}>
        <ThemeSync />
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: themeStyle({ backgroundColor: colors.background }),
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="(auth)/welcome" options={{ animation: 'fade' }} />
          <Stack.Screen name="(auth)/login" options={{ animation: 'fade' }} />
          <Stack.Screen
            name="(auth)/register"
            options={{ animation: 'slide_from_right', gestureEnabled: true }}
          />
          <Stack.Screen name="(customer)" options={{ animation: 'fade' }} />
          <Stack.Screen name="(staff)" options={{ animation: 'fade' }} />
        </Stack>
        <Toaster position="top-center" theme={resolved} />
        <LanguageSync />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
