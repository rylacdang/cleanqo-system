import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';

export function useMachineAssignmentRefresh(enabled: boolean, refresh: () => Promise<unknown>) {
  const refreshRef = useRef(refresh);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  const refreshingRef = useRef(false);

  useScreenFocusEffect(
    useCallback(() => {
      if (!enabled) return;

      let active = true;

      const run = async () => {
        if (!active || AppState.currentState !== 'active' || refreshingRef.current) return;

        refreshingRef.current = true;

        try {
          await refreshRef.current();
        } catch {
          // Keep cached booking data visible until the next refresh.
        } finally {
          refreshingRef.current = false;
        }
      };

      void run();

      const interval = setInterval(() => void run(), 10000);
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void run();
      });

      return () => {
        active = false;
        clearInterval(interval);
        subscription.remove();
      };
    }, [enabled]),
  );
}
