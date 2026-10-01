import { useCallback, type EffectCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { scheduleAfterPaint } from '@/utils/schedule-after-paint';

export function useScreenFocusEffect(effect: EffectCallback) {
  useFocusEffect(useCallback(() => scheduleAfterPaint(effect), [effect]));
}
