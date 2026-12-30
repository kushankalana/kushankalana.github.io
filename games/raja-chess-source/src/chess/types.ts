import type { Color, PieceSymbol, Square } from 'chess.js';

export type Language = 'si' | 'en';

export type RoutePage =
  | 'home'
  | 'play'
  | 'academy'
  | 'puzzles'
  | 'history'
  | 'stats'
  | 'settings'
  | 'about';

export type GameMode = 'ai' | 'local';

export type DifficultyLevel = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert';

export type BoardThemeId =
  | 'midnight'
  | 'wood'
  | 'royalGold'
  | 'marble'
  | 'forest'
  | 'ocean';

export type PieceStyleId = 'classic' | 'modern' | 'royal';

export type GameResultOutcome = 'white' | 'black' | 'draw' | null;

export type GameTerminationReason =
  | 'checkmate'
  | 'stalemate'
  | 'threefold_repetition'
  | 'fifty_move_rule'
  | 'insufficient_material'
  | 'draw_agreement'
  | 'resignation'
  | 'timeout'
  | null;

export interface TimeControl {
  id: string;
  category: 'bullet' | 'blitz' | 'rapid' | 'classical' | 'unlimited' | 'custom';
  label: string;
  initialSeconds: number; // 0 means unlimited
  incrementSeconds: number;
}

export interface MoveRecord {
  san: string;
  from: Square;
  to: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  fenAfter: string;
  moveNumber: number;
}

export interface GameConfig {
  mode: GameMode;
  difficulty: DifficultyLevel;
  playerColor: Color; // human color in AI mode
  whiteName: string;
  blackName: string;
  timeControl: TimeControl;
}

export interface SavedGameRecord {
  id: string;
  dateIso: string;
  mode: GameMode;
  difficulty?: DifficultyLevel;
  whiteName: string;
  blackName: string;
  playerColor?: Color;
  result: Exclude<GameResultOutcome, null>;
  reason: Exclude<GameTerminationReason, null>;
  movesCount: number;
  durationSeconds: number;
  timeControlLabel: string;
  pgn: string;
  finalFen: string;
}

export interface ActiveGameSnapshot {
  config: GameConfig;
  fen: string;
  pgn: string;
  whiteTimeMs: number;
  blackTimeMs: number;
  startedAtMs: number;
  flipped: boolean;
}

export interface UserSettings {
  language: Language;
  boardTheme: BoardThemeId;
  pieceStyle: PieceStyleId;
  soundEnabled: boolean;
  soundVolume: number; // 0 to 1
  showCoordinates: boolean;
  reducedMotion: boolean;
  highlightLegalMoves: boolean;
}

export interface UserStats {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winPercentage: number;
  currentStreak: number;
  bestStreak: number;
  aiGames: number;
  localGames: number;
}

export interface ChessLesson {
  id: string;
  category: 'beginner' | 'tactics';
  titleSi: string;
  titleEn: string;
  summarySi: string;
  summaryEn: string;
  explanationSi: string;
  explanationEn: string;
  fen: string;
  playerColor: Color;
  /** Valid interactive move sequence in UCI format (e.g. ['e2e4', 'e7e5']) */
  steps: {
    uci: string;
    san: string;
    promptSi: string;
    promptEn: string;
    autoPlay?: boolean; // opponent response
  }[];
}

export interface ChessPuzzle {
  id: string;
  category: 'mate1' | 'mate2' | 'fork' | 'pin' | 'tactical' | 'defense';
  rating: number;
  titleSi: string;
  titleEn: string;
  fen: string;
  /** Sequence of UCI moves: index 0, 2, ... are player moves; index 1, 3, ... are opponent replies */
  solutionUci: string[];
  hintSi: string;
  hintEn: string;
  explanationSi: string;
  explanationEn: string;
}
