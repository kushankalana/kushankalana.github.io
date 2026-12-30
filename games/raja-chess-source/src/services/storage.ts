import type {
  ActiveGameSnapshot,
  SavedGameRecord,
  UserSettings,
  UserStats,
} from '../chess/types';

const KEYS = {
  SETTINGS: 'raja_chess_settings_v1',
  ACTIVE_GAME: 'raja_chess_active_game_v1',
  HISTORY: 'raja_chess_history_v1',
  COMPLETED_LESSONS: 'raja_chess_lessons_v1',
  SOLVED_PUZZLES: 'raja_chess_puzzles_v1',
} as const;

export const DEFAULT_SETTINGS: UserSettings = {
  language: 'si',
  boardTheme: 'midnight',
  pieceStyle: 'royal',
  soundEnabled: true,
  soundVolume: 0.7,
  showCoordinates: true,
  reducedMotion: false,
  highlightLegalMoves: true,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / private browsing errors gracefully
  }
}

export function loadSettings(): UserSettings {
  const saved = safeRead<Partial<UserSettings>>(KEYS.SETTINGS, {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export function saveSettings(settings: UserSettings): void {
  safeWrite(KEYS.SETTINGS, settings);
}

export function loadActiveGame(): ActiveGameSnapshot | null {
  return safeRead<ActiveGameSnapshot | null>(KEYS.ACTIVE_GAME, null);
}

export function saveActiveGame(snapshot: ActiveGameSnapshot | null): void {
  if (!snapshot) {
    try {
      localStorage.removeItem(KEYS.ACTIVE_GAME);
    } catch {
      // ignore
    }
    return;
  }
  safeWrite(KEYS.ACTIVE_GAME, snapshot);
}

export function loadGameHistory(): SavedGameRecord[] {
  return safeRead<SavedGameRecord[]>(KEYS.HISTORY, []);
}

export function appendGameHistory(record: SavedGameRecord): SavedGameRecord[] {
  const existing = loadGameHistory();
  const updated = [record, ...existing].slice(0, 100);
  safeWrite(KEYS.HISTORY, updated);
  return updated;
}

export function clearGameHistory(): void {
  try {
    localStorage.removeItem(KEYS.HISTORY);
  } catch {
    // ignore
  }
}

export function loadCompletedLessons(): string[] {
  return safeRead<string[]>(KEYS.COMPLETED_LESSONS, []);
}

export function markLessonCompleted(lessonId: string): string[] {
  const current = new Set(loadCompletedLessons());
  current.add(lessonId);
  const arr = Array.from(current);
  safeWrite(KEYS.COMPLETED_LESSONS, arr);
  return arr;
}

export function loadSolvedPuzzles(): string[] {
  return safeRead<string[]>(KEYS.SOLVED_PUZZLES, []);
}

export function markPuzzleSolved(puzzleId: string): string[] {
  const current = new Set(loadSolvedPuzzles());
  current.add(puzzleId);
  const arr = Array.from(current);
  safeWrite(KEYS.SOLVED_PUZZLES, arr);
  return arr;
}

export function computeStats(history: SavedGameRecord[]): UserStats {
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let aiGames = 0;
  let localGames = 0;

  // Iterate oldest -> newest to compute current and best winning streaks accurately
  const chronological = [...history].reverse();
  let currentStreak = 0;
  let bestStreak = 0;

  for (const game of chronological) {
    if (game.mode === 'ai') aiGames++;
    else localGames++;

    if (game.result === 'draw') {
      draws++;
      currentStreak = 0;
      continue;
    }

    // For AI games, win/loss is from the human player's perspective.
    // For local 2P games, White's victory counts as a decisive win in personal stats.
    const isWin =
      game.mode === 'ai'
        ? (game.playerColor === 'w' && game.result === 'white') ||
          (game.playerColor === 'b' && game.result === 'black')
        : game.result === 'white';

    if (isWin) {
      wins++;
      currentStreak++;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
    } else {
      losses++;
      currentStreak = 0;
    }
  }

  const totalGames = history.length;
  const winPercentage = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

  return {
    totalGames,
    wins,
    losses,
    draws,
    winPercentage,
    currentStreak,
    bestStreak,
    aiGames,
    localGames,
  };
}
