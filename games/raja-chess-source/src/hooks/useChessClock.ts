import { useCallback, useEffect, useRef, useState } from 'react';
import type { Color } from 'chess.js';

export interface ClockState {
  whiteMs: number;
  blackMs: number;
  isRunning: boolean;
  isPaused: boolean;
}

/**
 * Pure timestamp-based clock calculation helper (tested directly in Vitest).
 * Immune to setInterval drift when browser tabs are backgrounded.
 */
export function calculateRemainingMs(
  baseMs: number,
  startedAtMs: number | null,
  nowMs: number
): number {
  if (startedAtMs === null) return Math.max(0, baseMs);
  const elapsed = Math.max(0, nowMs - startedAtMs);
  return Math.max(0, baseMs - elapsed);
}

export function formatClockMs(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSeconds = Math.ceil(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  // Show tenths of a second under 20 seconds
  if (safeMs < 20_000 && safeMs > 0) {
    const secs = Math.floor(safeMs / 1000);
    const tenths = Math.floor((safeMs % 1000) / 100);
    return `0:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

interface UseChessClockOptions {
  initialSeconds: number; // 0 = unlimited
  incrementSeconds: number;
  activeTurn: Color;
  isGameOver: boolean;
  hasGameStarted: boolean;
  onTimeout: (loser: Color) => void;
  initialWhiteMs?: number;
  initialBlackMs?: number;
}

export function useChessClock({
  initialSeconds,
  incrementSeconds,
  activeTurn,
  isGameOver,
  hasGameStarted,
  onTimeout,
  initialWhiteMs,
  initialBlackMs,
}: UseChessClockOptions) {
  const isUnlimited = initialSeconds <= 0;
  const defaultMs = initialSeconds * 1000;

  const [whiteMs, setWhiteMs] = useState<number>(initialWhiteMs ?? defaultMs);
  const [blackMs, setBlackMs] = useState<number>(initialBlackMs ?? defaultMs);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const whiteBaseRef = useRef<number>(initialWhiteMs ?? defaultMs);
  const blackBaseRef = useRef<number>(initialBlackMs ?? defaultMs);
  const turnStartRef = useRef<number | null>(null);
  const activeTurnRef = useRef<Color>(activeTurn);
  const timedOutRef = useRef<boolean>(false);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  // Reset clock cleanly when time control changes
  const resetClock = useCallback(
    (newInitialSeconds: number, overrideWhiteMs?: number, overrideBlackMs?: number) => {
      const ms = newInitialSeconds * 1000;
      const w = overrideWhiteMs ?? ms;
      const b = overrideBlackMs ?? ms;
      whiteBaseRef.current = w;
      blackBaseRef.current = b;
      turnStartRef.current = null;
      timedOutRef.current = false;
      setWhiteMs(w);
      setBlackMs(b);
      setIsPaused(false);
    },
    []
  );

  // Commit elapsed time and add increment when a player completes their move
  const commitMove = useCallback(
    (moverColor: Color) => {
      if (isUnlimited || isGameOver) return;
      const now = Date.now();
      const incMs = incrementSeconds * 1000;

      if (moverColor === 'w') {
        const remaining = calculateRemainingMs(whiteBaseRef.current, turnStartRef.current, now);
        const updated = remaining > 0 ? remaining + incMs : 0;
        whiteBaseRef.current = updated;
        setWhiteMs(updated);
      } else {
        const remaining = calculateRemainingMs(blackBaseRef.current, turnStartRef.current, now);
        const updated = remaining > 0 ? remaining + incMs : 0;
        blackBaseRef.current = updated;
        setBlackMs(updated);
      }

      turnStartRef.current = now;
    },
    [isUnlimited, isGameOver, incrementSeconds]
  );

  const togglePause = useCallback(() => {
    if (isUnlimited || isGameOver) return;
    setIsPaused((prev) => {
      const now = Date.now();
      if (!prev) {
        // Pausing: freeze remaining time into base
        if (turnStartRef.current !== null) {
          if (activeTurnRef.current === 'w') {
            whiteBaseRef.current = calculateRemainingMs(whiteBaseRef.current, turnStartRef.current, now);
            setWhiteMs(whiteBaseRef.current);
          } else {
            blackBaseRef.current = calculateRemainingMs(blackBaseRef.current, turnStartRef.current, now);
            setBlackMs(blackBaseRef.current);
          }
          turnStartRef.current = null;
        }
        return true;
      } else {
        // Resuming
        turnStartRef.current = now;
        return false;
      }
    });
  }, [isUnlimited, isGameOver]);

  useEffect(() => {
    activeTurnRef.current = activeTurn;
  }, [activeTurn]);

  useEffect(() => {
    if (isUnlimited || isGameOver || isPaused || !hasGameStarted) {
      turnStartRef.current = null;
      return;
    }

    if (turnStartRef.current === null) {
      turnStartRef.current = Date.now();
    }

    const tick = () => {
      if (timedOutRef.current || turnStartRef.current === null) return;
      const now = Date.now();

      if (activeTurnRef.current === 'w') {
        const rem = calculateRemainingMs(whiteBaseRef.current, turnStartRef.current, now);
        setWhiteMs(rem);
        if (rem <= 0) {
          timedOutRef.current = true;
          whiteBaseRef.current = 0;
          turnStartRef.current = null;
          onTimeoutRef.current('w');
        }
      } else {
        const rem = calculateRemainingMs(blackBaseRef.current, turnStartRef.current, now);
        setBlackMs(rem);
        if (rem <= 0) {
          timedOutRef.current = true;
          blackBaseRef.current = 0;
          turnStartRef.current = null;
          onTimeoutRef.current('b');
        }
      }
    };

    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [isUnlimited, isGameOver, isPaused, hasGameStarted, activeTurn]);

  return {
    whiteMs,
    blackMs,
    isUnlimited,
    isPaused,
    resetClock,
    commitMove,
    togglePause,
  };
}
