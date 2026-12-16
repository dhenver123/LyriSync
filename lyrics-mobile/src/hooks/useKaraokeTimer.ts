import { useCallback, useEffect, useRef, useState } from 'react';

interface KaraokeTimer {
  elapsedSeconds: number;
  durationSeconds: number;
  isPlaying: boolean;
  play: () => void;
  pause: () => void;
  reset: () => void;
  seekTo: (seconds: number) => void;
}

export function useKaraokeTimer(duration: number): KaraokeTimer {
  const durationMs = Number.isFinite(duration) && duration > 0 ? duration * 1000 : 0;
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const elapsedOffsetMs = useRef(0);
  const startedAtMs = useRef<number | null>(null);

  const getElapsedMs = useCallback(() => {
    const runningElapsed =
      startedAtMs.current === null ? 0 : Date.now() - startedAtMs.current;
    return Math.min(durationMs, Math.max(0, elapsedOffsetMs.current + runningElapsed));
  }, [durationMs]);

  const play = useCallback(() => {
    if (durationMs <= 0) {
      return;
    }

    const currentElapsed = getElapsedMs();
    const startFrom = currentElapsed >= durationMs ? 0 : currentElapsed;
    elapsedOffsetMs.current = startFrom;
    startedAtMs.current = Date.now();
    setElapsedMs(startFrom);
    setIsPlaying(true);
  }, [durationMs, getElapsedMs]);

  const pause = useCallback(() => {
    const currentElapsed = getElapsedMs();
    elapsedOffsetMs.current = currentElapsed;
    startedAtMs.current = null;
    setElapsedMs(currentElapsed);
    setIsPlaying(false);
  }, [getElapsedMs]);

  const reset = useCallback(() => {
    elapsedOffsetMs.current = 0;
    startedAtMs.current = null;
    setElapsedMs(0);
    setIsPlaying(false);
  }, []);

  const seekTo = useCallback(
    (seconds: number) => {
      if (!Number.isFinite(seconds)) {
        return;
      }

      const targetMs = Math.min(durationMs, Math.max(0, seconds * 1000));
      elapsedOffsetMs.current = targetMs;
      setElapsedMs(targetMs);

      if (targetMs >= durationMs) {
        startedAtMs.current = null;
        setIsPlaying(false);
      } else if (startedAtMs.current !== null) {
        startedAtMs.current = Date.now();
      }
    },
    [durationMs],
  );

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const interval = setInterval(() => {
      const currentElapsed = getElapsedMs();
      setElapsedMs(currentElapsed);

      if (currentElapsed >= durationMs) {
        elapsedOffsetMs.current = currentElapsed;
        startedAtMs.current = null;
        setIsPlaying(false);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [durationMs, getElapsedMs, isPlaying]);

  useEffect(() => {
    if (elapsedOffsetMs.current > durationMs) {
      elapsedOffsetMs.current = durationMs;
      setElapsedMs(durationMs);
    }
  }, [durationMs]);

  return {
    elapsedSeconds: elapsedMs / 1000,
    durationSeconds: durationMs / 1000,
    isPlaying,
    play,
    pause,
    reset,
    seekTo,
  };
}
