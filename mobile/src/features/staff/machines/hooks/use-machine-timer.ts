import { t, useTranslation } from '@/localization';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useScreenFocusEffect } from '@/hooks/use-screen-focus-effect';

export interface LiveTimerState {
  remainingSeconds: number;
  remainingMinutes: number;
  formattedTime: string; // e.g., "17:24" or "00:05"
  displayLabel: string; // e.g., "17m 24s left" or "Finished"
  progressPercentage: number;
  isFinished: boolean;
}

function formatSeconds(totalSecs: number): {
  formattedTime: string;
  displayLabel: string;
  hours: number;
  mins: number;
  secs: number;
} {
  const clampedSecs = Math.max(0, totalSecs);
  const hours = Math.floor(clampedSecs / 3600);
  const mins = Math.floor((clampedSecs % 3600) / 60);
  const secs = clampedSecs % 60;

  let formattedTime: string;

  if (hours > 0) {
    formattedTime = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else {
    formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  let displayLabel: string;

  if (clampedSecs <= 0) {
    displayLabel = t('Finished');
  } else if (hours > 0) {
    displayLabel = t('{value1}h {value2}m left', { value1: hours, value2: mins });
  } else if (mins > 0) {
    displayLabel = t('{value1}m {value2}s left', { value1: mins, value2: secs });
  } else {
    displayLabel = t('{value1}s left', { value1: secs });
  }

  return { formattedTime, displayLabel, hours, mins, secs };
}

export function useMachineTimer(
  startedAt: string | null | undefined,
  endsAt: string | null | undefined,
  durationMinutes: number | undefined,
  isActiveRunning: boolean = true,
  initialRemainingSeconds?: number,
  initialProgressPercentage?: number,
  onFinished?: () => void,
): LiveTimerState {
  const { t } = useTranslation();
  const [now, setNow] = useState<number>(() => Date.now());

  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  const hasTriggeredRef = useRef(false);

  useEffect(() => {
    hasTriggeredRef.current = false;
  }, [endsAt]);

  useScreenFocusEffect(
    useCallback(() => {
      if (!endsAt || !startedAt || !isActiveRunning) {
        return;
      }

      let active = true;

      const updateTimer = () => {
        if (!active) return;

        const currentTime = Date.now();

        setNow(currentTime);

        if (currentTime >= new Date(endsAt).getTime() && !hasTriggeredRef.current) {
          hasTriggeredRef.current = true;
          onFinishedRef.current?.();
        }
      };

      const interval = setInterval(updateTimer, 1000);

      updateTimer();

      return () => {
        active = false;
        clearInterval(interval);
      };
    }, [startedAt, endsAt, isActiveRunning]),
  );

  const isRunning = Boolean(endsAt && startedAt && isActiveRunning);

  const startMs = startedAt ? new Date(startedAt).getTime() : 0;
  const endMs = endsAt ? new Date(endsAt).getTime() : 0;
  const totalDurationMs = Math.max(1000, endMs - startMs);
  const remainingMs = endMs - now;
  const remainingSecs = isRunning
    ? Math.max(0, Math.ceil(remainingMs / 1000))
    : (initialRemainingSeconds ?? 0);

  const isFinished = isRunning && remainingSecs <= 0;

  if (!isRunning) {
    const fallbackFormatted = formatSeconds(initialRemainingSeconds ?? 0);

    return {
      remainingSeconds: initialRemainingSeconds ?? 0,
      remainingMinutes: Math.ceil((initialRemainingSeconds ?? 0) / 60),
      formattedTime: fallbackFormatted.formattedTime,
      displayLabel:
        (initialRemainingSeconds ?? 0) <= 0 ? t('Finished') : fallbackFormatted.displayLabel,
      progressPercentage: initialProgressPercentage ?? 0,
      isFinished: false,
    };
  }

  const elapsedMs = Math.max(0, now - startMs);
  const progressPercentage = Math.min(
    100,
    Math.max(0, Math.round((elapsedMs / totalDurationMs) * 100)),
  );
  const formatted = formatSeconds(remainingSecs);

  return {
    remainingSeconds: remainingSecs,
    remainingMinutes: Math.ceil(remainingSecs / 60),
    formattedTime: formatted.formattedTime,
    displayLabel: isFinished ? t('Finished') : formatted.displayLabel,
    progressPercentage,
    isFinished,
  };
}
