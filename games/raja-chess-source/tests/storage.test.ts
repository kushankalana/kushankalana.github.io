import { describe, it, expect, beforeEach } from 'vitest';
import {
  appendGameHistory,
  clearGameHistory,
  computeStats,
  DEFAULT_SETTINGS,
  loadActiveGame,
  loadGameHistory,
  loadSettings,
  saveActiveGame,
  saveSettings,
} from '../src/services/storage';
import { TIME_CONTROLS } from '../src/data/timeControls';
import type { SavedGameRecord } from '../src/chess/types';

describe('Local Storage & Statistics Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves and loads user settings with defaults', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    const updated = { ...DEFAULT_SETTINGS, boardTheme: 'royalGold' as const, language: 'en' as const };
    saveSettings(updated);
    expect(loadSettings()).toEqual(updated);
  });

  it('saves, resumes, and clears active game snapshots', () => {
    expect(loadActiveGame()).toBeNull();
    saveActiveGame({
      config: {
        mode: 'ai',
        difficulty: 'hard',
        playerColor: 'w',
        whiteName: 'You',
        blackName: 'Stockfish',
        timeControl: TIME_CONTROLS[4],
      },
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      pgn: '1. e4',
      whiteTimeMs: 590_000,
      blackTimeMs: 600_000,
      startedAtMs: Date.now(),
      flipped: false,
    });
    expect(loadActiveGame()?.pgn).toBe('1. e4');
    saveActiveGame(null);
    expect(loadActiveGame()).toBeNull();
  });

  it('computes accurate win rate, streaks, and clears history cleanly', () => {
    const baseRecord: Omit<SavedGameRecord, 'id' | 'result'> = {
      dateIso: new Date().toISOString(),
      mode: 'ai',
      difficulty: 'medium',
      whiteName: 'You',
      blackName: 'Stockfish',
      playerColor: 'w',
      reason: 'checkmate',
      movesCount: 24,
      durationSeconds: 180,
      timeControlLabel: '10+0',
      pgn: '1. e4 e5',
      finalFen: '8/8/8/8/8/8/8/8 w - - 0 1',
    };

    // Append oldest -> newest (appendGameHistory prepends newest first)
    appendGameHistory({ ...baseRecord, id: '1', result: 'white' }); // win (streak 1)
    appendGameHistory({ ...baseRecord, id: '2', result: 'white' }); // win (streak 2)
    appendGameHistory({ ...baseRecord, id: '3', result: 'draw' }); // draw (streak 0)
    appendGameHistory({ ...baseRecord, id: '4', result: 'white' }); // win (streak 1)

    const hist = loadGameHistory();
    expect(hist.length).toBe(4);

    const stats = computeStats(hist);
    expect(stats.totalGames).toBe(4);
    expect(stats.wins).toBe(3);
    expect(stats.draws).toBe(1);
    expect(stats.losses).toBe(0);
    expect(stats.winPercentage).toBe(75);
    expect(stats.bestStreak).toBe(2);
    expect(stats.currentStreak).toBe(1);

    clearGameHistory();
    expect(loadGameHistory()).toEqual([]);
  });
});
