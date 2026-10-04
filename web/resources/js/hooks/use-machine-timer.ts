import { useEffect, useMemo, useRef, useState } from 'react';

export interface LiveTimerState {
    remainingSeconds: number;
    remainingMinutes: number;
    formattedTime: string; // e.g., "17:24" or "00:05"
    displayLabel: string; // e.g., "17m 24s left" or "5s left"
    progressPercentage: number;
    isFinished: boolean;
    colonBlink: boolean;
}

// Global session tracking of already completed cycle notifications to prevent any repeat triggers
const notifiedCycles = new Set<string>();

/**
 * Format raw seconds into digital clock string (e.g. "17:24" or "01:12:05")
 */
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
        displayLabel = 'Finished';
    } else if (hours > 0) {
        displayLabel = `${hours}h ${mins}m left`;
    } else if (mins > 0) {
        displayLabel = `${mins}m ${secs}s left`;
    } else {
        displayLabel = `${secs}s left`;
    }

    return { formattedTime, displayLabel, hours, mins, secs };
}

/**
 * Real-time deterministic countdown timer hook for laundry machine cycles.
 * - Prevents React SSR Hydration Mismatch by matching the initial server snapshot on first frame.
 * - Uses Date.now() wall-clock comparison to prevent drift when backgrounded.
 * - Only triggers onFinished if the machine is actively in 'running' state and crosses the 0s threshold.
 * - Never triggers false alarms for already completed machines on initial mount.
 * - Automatically pauses interval processing during tab backgrounding via Page Visibility API.
 */
export function useMachineTimer(
    startedAt: string | null | undefined,
    endsAt: string | null | undefined,
    durationMinutes: number | undefined,
    isActiveRunning: boolean = true,
    initialRemainingSeconds?: number,
    initialProgressPercentage?: number,
    onFinished?: () => void,
): LiveTimerState {
    const [hasMounted, setHasMounted] = useState(false);
    const [now, setNow] = useState<number>(() => Date.now());

    // Mark as mounted on the client to switch from server snapshot to live clock
    useEffect(() => {
        setHasMounted(true);
    }, []);

    // Keep onFinished in a stable ref so changes in callback reference do not restart effects
    const onFinishedRef = useRef(onFinished);
    useEffect(() => {
        onFinishedRef.current = onFinished;
    }, [onFinished]);

    // Track whether this specific hook instance has already triggered completion
    const hasTriggeredInstanceRef = useRef(false);

    useEffect(() => {
        hasTriggeredInstanceRef.current = false;
    }, [endsAt]);

    useEffect(() => {
        // If not running or no end time, no need to run intervals
        if (!endsAt || !startedAt || !isActiveRunning) {
            return;
        }

        const endsAtMs = new Date(endsAt).getTime();
        const cycleKey = `${endsAt}-${startedAt}`;

        // If already past end time upon mount, do NOT trigger false toast!
        // Mark it as already processed in session so it remains quiet.
        if (Date.now() >= endsAtMs) {
            notifiedCycles.add(cycleKey);
            hasTriggeredInstanceRef.current = true;
            return;
        }

        const handleTick = () => {
            const current = Date.now();
            setNow(current);

            if (current >= endsAtMs) {
                if (
                    !hasTriggeredInstanceRef.current &&
                    !notifiedCycles.has(cycleKey)
                ) {
                    hasTriggeredInstanceRef.current = true;
                    notifiedCycles.add(cycleKey);
                    onFinishedRef.current?.();
                }
            }
        };

        // Run interval every 1 second
        let interval: ReturnType<typeof setInterval> | null = setInterval(
            handleTick,
            1000,
        );

        // Page Visibility API: Pause interval when tab is backgrounded to save CPU/battery
        const handleVisibilityChange = () => {
            if (document.hidden) {
                if (interval) {
                    clearInterval(interval);
                    interval = null;
                }
            } else {
                // Instantly sync time upon returning
                handleTick();
                if (!interval) {
                    interval = setInterval(handleTick, 1000);
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            if (interval) clearInterval(interval);
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
        };
    }, [endsAt, startedAt, isActiveRunning]);

    return useMemo(() => {
        if (!endsAt || !startedAt) {
            return {
                remainingSeconds: 0,
                remainingMinutes: 0,
                formattedTime: '--:--',
                displayLabel: 'Ready',
                progressPercentage: 0,
                isFinished: false,
                colonBlink: true,
            };
        }

        // During SSR and initial hydration frame, render initial server snapshot to prevent hydration mismatch
        if (
            (!hasMounted || !isActiveRunning) &&
            initialRemainingSeconds !== undefined
        ) {
            const formatted = formatSeconds(initialRemainingSeconds);
            const isFinished = initialRemainingSeconds <= 0;
            return {
                remainingSeconds: initialRemainingSeconds,
                remainingMinutes: formatted.mins,
                formattedTime: formatted.formattedTime,
                displayLabel: formatted.displayLabel,
                progressPercentage: initialProgressPercentage ?? 0,
                isFinished,
                colonBlink: initialRemainingSeconds % 2 === 0,
            };
        }

        const endsAtMs = new Date(endsAt).getTime();
        const startedAtMs = new Date(startedAt).getTime();
        const totalDurationMs = Math.max(1000, endsAtMs - startedAtMs);
        const remainingMs = Math.max(0, endsAtMs - now);
        const elapsedMs = Math.min(
            totalDurationMs,
            totalDurationMs - remainingMs,
        );

        const remainingSeconds = Math.ceil(remainingMs / 1000);
        const formatted = formatSeconds(remainingSeconds);

        const progressPercentage = Math.min(
            100,
            Math.max(0, (elapsedMs / totalDurationMs) * 100),
        );
        const isFinished = remainingSeconds <= 0;
        const colonBlink = remainingSeconds % 2 === 0;

        return {
            remainingSeconds,
            remainingMinutes: formatted.mins,
            formattedTime: formatted.formattedTime,
            displayLabel: formatted.displayLabel,
            progressPercentage,
            isFinished,
            colonBlink,
        };
    }, [
        endsAt,
        startedAt,
        now,
        hasMounted,
        isActiveRunning,
        initialRemainingSeconds,
        initialProgressPercentage,
    ]);
}
