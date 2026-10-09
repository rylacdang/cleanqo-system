import { useEffect, useLayoutEffect } from 'react';
import { AppState, useColorScheme } from 'react-native';
import { useColorScheme as useNativeWindColorScheme } from 'nativewind';
import NetInfo from '@react-native-community/netinfo';
import { themeService } from '@/services/theme';
import { useAuthStore } from '@/store/use-auth-store';
import { useThemeStore } from '@/store/use-theme-store';
import { resolveTheme } from './preferences';

export function ThemeSync() {
  const preference = useThemeStore((state) => state.preference);
  const token = useAuthStore((state) => state.token);
  const device = useColorScheme();
  const { setColorScheme } = useNativeWindColorScheme();

  useLayoutEffect(() => {
    setColorScheme(preference);

    const resolved = resolveTheme(preference, device);

    if (useThemeStore.getState().resolved !== resolved) useThemeStore.setState({ resolved });
  }, [preference, device, setColorScheme]);

  useEffect(() => {
    if (!token) return;

    void themeService.syncPending();

    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void themeService.syncPending();
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) void themeService.syncPending();
    });

    return () => {
      listener.remove();
      unsubscribe();
    };
  }, [token]);

  return null;
}
