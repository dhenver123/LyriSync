import { useCallback, useEffect, useRef, useState } from 'react';

interface KaraokeTimer {
  elapsedSeconds: number;
  durationSeconds: number;
  isPlaying: boolean;
  hasStarted: boolean;
  play: () => void;
  pause: () => void;
  reset: () => void;
  seekTo: (seconds: number) => void;
}

export function useKaraokeTimer(durationSec: number): KaraokeTimer {
  const durationSeconds = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0;
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const elapsedRef = useRef(0);
  const startOffsetRef = useRef(0);
  const startTimestampRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimerInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const clampElapsed = useCallback(
    (seconds: number) => Math.min(durationSeconds, Math.max(0, seconds)),
    [durationSeconds],
  );

  const updateElapsed = useCallback(
    (seconds: number) => {
      const clampedSeconds = clampElapsed(seconds);
      elapsedRef.current = clampedSeconds;
      setElapsedSeconds(clampedSeconds);
      return clampedSeconds;
    },
    [clampElapsed],
  );

  const getCurrentElapsed = useCallback(() => {
    if (startTimestampRef.current === null) {
      return elapsedRef.current;
    }

    return clampElapsed(
      startOffsetRef.current + (Date.now() - startTimestampRef.current) / 1000,
    );
  }, [clampElapsed]);

  const stopAtDuration = useCallback(
    (seconds: number) => {
      startOffsetRef.current = seconds;
      startTimestampRef.current = null;
      clearTimerInterval();
      setIsPlaying(false);
    },
    [clearTimerInterval],
  );

  const tick = useCallback(() => {
    if (startTimestampRef.current === null) {
      clearTimerInterval();
      return;
    }

    const currentSeconds = updateElapsed(getCurrentElapsed());
    if (currentSeconds >= durationSeconds) {
      stopAtDuration(currentSeconds);
    }
  }, [clearTimerInterval, durationSeconds, getCurrentElapsed, stopAtDuration, updateElapsed]);

  const tickRef = useRef(tick);
  tickRef.current = tick;

  const play = useCallback(() => {
    if (durationSeconds <= 0 || startTimestampRef.current !== null) {
      return;
    }

    const currentSeconds = getCurrentElapsed();
    const startFrom = currentSeconds >= durationSeconds ? 0 : currentSeconds;

    clearTimerInterval();
    updateElapsed(startFrom);
    startOffsetRef.current = startFrom;
    startTimestampRef.current = Date.now();
    setHasStarted(true);
    setIsPlaying(true);
    intervalRef.current = setInterval(() => tickRef.current(), 100);
  }, [clearTimerInterval, durationSeconds, getCurrentElapsed, updateElapsed]);

  const pause = useCallback(() => {
    const currentSeconds = updateElapsed(getCurrentElapsed());
    clearTimerInterval();
    startOffsetRef.current = currentSeconds;
    startTimestampRef.current = null;
    setIsPlaying(false);
  }, [clearTimerInterval, getCurrentElapsed, updateElapsed]);

  const reset = useCallback(() => {
    clearTimerInterval();
    startOffsetRef.current = 0;
    startTimestampRef.current = null;
    updateElapsed(0);
    setHasStarted(false);
    setIsPlaying(false);
  }, [clearTimerInterval, updateElapsed]);

  const seekTo = useCallback(
    (seconds: number) => {
      if (!Number.isFinite(seconds)) {
        return;
      }

      const targetSeconds = updateElapsed(seconds);
      startOffsetRef.current = targetSeconds;
      setHasStarted(true);

      if (targetSeconds >= durationSeconds) {
        stopAtDuration(targetSeconds);
      } else if (startTimestampRef.current !== null) {
        startTimestampRef.current = Date.now();
      }
    },
    [durationSeconds, stopAtDuration, updateElapsed],
  );

  useEffect(() => {
    const currentSeconds = updateElapsed(getCurrentElapsed());
    if (startTimestampRef.current !== null && currentSeconds >= durationSeconds) {
      stopAtDuration(currentSeconds);
    }
  }, [durationSeconds, getCurrentElapsed, stopAtDuration, updateElapsed]);

  useEffect(
    () => () => {
      clearTimerInterval();
      startTimestampRef.current = null;
    },
    [clearTimerInterval],
  );

  return {
    elapsedSeconds,
    durationSeconds,
    isPlaying,
    hasStarted,
    play,
    pause,
    reset,
    seekTo,
  };
}
