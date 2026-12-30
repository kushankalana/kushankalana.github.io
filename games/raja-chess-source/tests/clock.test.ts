import { describe, it, expect } from 'vitest';
import { calculateRemainingMs, formatClockMs } from '../src/hooks/useChessClock';

describe('Chess Clock — Timestamp Accuracy & Formatting', () => {
  it('computes accurate elapsed time without interval drift', () => {
    const baseMs = 300_000; // 5 minutes
    const start = 1_000_000;
    const after45Seconds = start + 45_000;
    expect(calculateRemainingMs(baseMs, start, after45Seconds)).toBe(255_000);
  });

  it('never returns negative time when timeout occurs', () => {
    const baseMs = 10_000;
    const start = 1_000_000;
    const afterOneMinute = start + 60_000;
    expect(calculateRemainingMs(baseMs, start, afterOneMinute)).toBe(0);
  });

  it('returns base time unchanged when clock is paused (startedAtMs is null)', () => {
    expect(calculateRemainingMs(180_000, null, 9_999_999)).toBe(180_000);
  });

  it('formats minutes, seconds, hours, and sub-20s tenths correctly', () => {
    expect(formatClockMs(600_000)).toBe('10:00');
    expect(formatClockMs(65_000)).toBe('1:05');
    expect(formatClockMs(12_400)).toBe('0:12.4');
    expect(formatClockMs(0)).toBe('0:00');
    expect(formatClockMs(3_661_000)).toBe('1:01:01');
  });
});
