import { useCallback, useEffect, useRef, useState } from 'react';
import type { Color, PieceSymbol, Square } from 'chess.js';
import { ChessGameEngine } from '../chess/gameEngine';
import type {
  ActiveGameSnapshot,
  GameConfig,
  GameResultOutcome,
  GameTerminationReason,
  SavedGameRecord,
  UserSettings,
} from '../chess/types';
import { StockfishController } from '../engine/stockfishWorker';
import { TIME_CONTROLS } from '../data/timeControls';
import { appendGameHistory, saveActiveGame } from '../services/storage';
import { useChessClock } from './useChessClock';
import { useSound } from './useSound';

export const DEFAULT_GAME_CONFIG: GameConfig = {
  mode: 'ai',
  difficulty: 'medium',
  playerColor: 'w',
  whiteName: 'ඔබ',
  blackName: 'Stockfish (මධ්‍යම)',
  timeControl: TIME_CONTROLS[4], // Rapid 10+0
};

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

export function useChessGame(
  settings: UserSettings,
  initialSnapshot: ActiveGameSnapshot | null,
  onHistoryUpdated: (records: SavedGameRecord[]) => void
) {
  const engineRef = useRef<ChessGameEngine>(new ChessGameEngine());
  const stockfishRef = useRef<StockfishController | null>(null);
  const startedAtRef = useRef<number>(initialSnapshot?.startedAtMs ?? Date.now());
  const recordedGameRef = useRef<boolean>(false);

  const [config, setConfig] = useState<GameConfig>(initialSnapshot?.config ?? DEFAULT_GAME_CONFIG);
  const [fen, setFen] = useState<string>(() => {
    if (initialSnapshot) {
      if (initialSnapshot.pgn && engineRef.current.loadPgn(initialSnapshot.pgn)) {
        return engineRef.current.fen;
      }
      if (initialSnapshot.fen && engineRef.current.loadFen(initialSnapshot.fen)) {
        return engineRef.current.fen;
      }
    }
    return engineRef.current.fen;
  });

  const [flipped, setFlipped] = useState<boolean>(
    initialSnapshot?.flipped ?? (config.mode === 'ai' && config.playerColor === 'b')
  );
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [drawOfferBy, setDrawOfferBy] = useState<Color | null>(null);
  const [manualOutcome, setManualOutcome] = useState<{
    outcome: Exclude<GameResultOutcome, null>;
    reason: Exclude<GameTerminationReason, null>;
  } | null>(null);
  const [showResultModal, setShowResultModal] = useState<boolean>(false);

  const { play } = useSound(settings.soundEnabled, settings.soundVolume);

  // Initialize Stockfish controller lazily
  useEffect(() => {
    const sf = new StockfishController();
    stockfishRef.current = sf;
    return () => {
      sf.terminate();
      stockfishRef.current = null;
    };
  }, []);

  const status = engineRef.current.getStatus();
  const isGameOver = status.isGameOver || manualOutcome !== null;
  const effectiveOutcome: GameResultOutcome = manualOutcome?.outcome ?? status.outcome;
  const effectiveReason: GameTerminationReason = manualOutcome?.reason ?? status.reason;
  const moves = engineRef.current.getMoveHistory();
  const lastMoveObj = engineRef.current.getLastMove();
  const captured = engineRef.current.getCapturedSummary();

  const recordFinishedGame = useCallback(
    (
      outcome: Exclude<GameResultOutcome, null>,
      reason: Exclude<GameTerminationReason, null>,
      activeConfig: GameConfig
    ) => {
      if (recordedGameRef.current) return;
      recordedGameRef.current = true;

      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const record: SavedGameRecord = {
        id: `game-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dateIso: new Date().toISOString(),
        mode: activeConfig.mode,
        difficulty: activeConfig.mode === 'ai' ? activeConfig.difficulty : undefined,
        whiteName: activeConfig.whiteName,
        blackName: activeConfig.blackName,
        playerColor: activeConfig.mode === 'ai' ? activeConfig.playerColor : undefined,
        result: outcome,
        reason,
        movesCount: engineRef.current.getMoveHistory().length,
        durationSeconds,
        timeControlLabel: activeConfig.timeControl.label,
        pgn: engineRef.current.pgn,
        finalFen: engineRef.current.fen,
      };

      const updated = appendGameHistory(record);
      onHistoryUpdated(updated);
      saveActiveGame(null);
      setShowResultModal(true);
    },
    [onHistoryUpdated]
  );

  const handleTimeout = useCallback(
    (loser: Color) => {
      stockfishRef.current?.stop();
      setIsAiThinking(false);
      const winner: Exclude<GameResultOutcome, null> = loser === 'w' ? 'black' : 'white';
      setManualOutcome({ outcome: winner, reason: 'timeout' });
      play('end');
      recordFinishedGame(winner, 'timeout', config);
    },
    [config, play, recordFinishedGame]
  );

  const clock = useChessClock({
    initialSeconds: config.timeControl.initialSeconds,
    incrementSeconds: config.timeControl.incrementSeconds,
    activeTurn: status.turn,
    isGameOver,
    hasGameStarted: moves.length > 0 || (config.mode === 'ai' && config.playerColor === 'b'),
    onTimeout: handleTimeout,
    initialWhiteMs: initialSnapshot?.whiteTimeMs,
    initialBlackMs: initialSnapshot?.blackTimeMs,
  });

  // Persist active game snapshot on each move
  useEffect(() => {
    if (isGameOver) {
      saveActiveGame(null);
      return;
    }
    if (moves.length > 0) {
      saveActiveGame({
        config,
        fen,
        pgn: engineRef.current.pgn,
        whiteTimeMs: clock.whiteMs,
        blackTimeMs: clock.blackMs,
        startedAtMs: startedAtRef.current,
        flipped,
      });
    }
  }, [fen, config, isGameOver, flipped, moves.length, clock.whiteMs, clock.blackMs]);

  const executeMove = useCallback(
    (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'k' | 'p'>) => {
      const mover = engineRef.current.turn;
      const move = engineRef.current.makeMove(from, to, promotion);
      if (!move) return false;

      clock.commitMove(mover);
      setDrawOfferBy(null);
      const nextStatus = engineRef.current.getStatus();
      setFen(engineRef.current.fen);

      if (nextStatus.isCheckmate) {
        play('checkmate');
        if (nextStatus.outcome && nextStatus.reason) {
          recordFinishedGame(nextStatus.outcome, nextStatus.reason, config);
        }
      } else if (nextStatus.isGameOver) {
        play('end');
        if (nextStatus.outcome && nextStatus.reason) {
          recordFinishedGame(nextStatus.outcome, nextStatus.reason, config);
        }
      } else if (nextStatus.isCheck) {
        play('check');
      } else if (move.promotion) {
        play('promotion');
      } else if (move.captured) {
        play('capture');
      } else {
        play('move');
      }

      return true;
    },
    [clock, config, play, recordFinishedGame]
  );

  // Trigger Stockfish AI automatically when it's AI's turn
  useEffect(() => {
    if (config.mode !== 'ai' || isGameOver) return;
    const aiColor: Color = config.playerColor === 'w' ? 'b' : 'w';
    if (engineRef.current.turn !== aiColor) return;

    let cancelled = false;
    setIsAiThinking(true);

    const currentFen = engineRef.current.fen;
    stockfishRef.current
      ?.getBestMove(currentFen, config.difficulty)
      .then((uci) => {
        if (cancelled || !uci) {
          setIsAiThinking(false);
          return;
        }
        const from = uci.slice(0, 2) as Square;
        const to = uci.slice(2, 4) as Square;
        const promo = uci.length >= 5 ? (uci[4] as Exclude<PieceSymbol, 'k' | 'p'>) : undefined;
        setIsAiThinking(false);
        executeMove(from, to, promo);
      })
      .catch(() => {
        setIsAiThinking(false);
      });

    return () => {
      cancelled = true;
      stockfishRef.current?.stop();
    };
  }, [fen, config.mode, config.playerColor, config.difficulty, isGameOver, executeMove]);

  const handlePlayerMoveAttempt = useCallback(
    (from: Square, to: Square) => {
      if (isGameOver || isAiThinking) return;
      if (config.mode === 'ai' && engineRef.current.turn !== config.playerColor) return;

      if (engineRef.current.isPromotionMove(from, to)) {
        setPendingPromotion({ from, to, color: engineRef.current.turn });
        return;
      }

      executeMove(from, to);
    },
    [isGameOver, isAiThinking, config.mode, config.playerColor, executeMove]
  );

  const confirmPromotion = useCallback(
    (piece: Exclude<PieceSymbol, 'k' | 'p'>) => {
      if (!pendingPromotion) return;
      const { from, to } = pendingPromotion;
      setPendingPromotion(null);
      executeMove(from, to, piece);
    },
    [pendingPromotion, executeMove]
  );

  const cancelPromotion = useCallback(() => {
    setPendingPromotion(null);
  }, []);

  const startNewGame = useCallback(
    (newConfig: GameConfig) => {
      stockfishRef.current?.stop();
      setIsAiThinking(false);
      engineRef.current.reset();
      recordedGameRef.current = false;
      startedAtRef.current = Date.now();
      setConfig(newConfig);
      setManualOutcome(null);
      setDrawOfferBy(null);
      setPendingPromotion(null);
      setShowResultModal(false);
      setFlipped(newConfig.mode === 'ai' && newConfig.playerColor === 'b');
      clock.resetClock(newConfig.timeControl.initialSeconds);
      setFen(engineRef.current.fen);
      saveActiveGame(null);
      play('start');
    },
    [clock, play]
  );

  const restartGame = useCallback(() => {
    startNewGame(config);
  }, [config, startNewGame]);

  const undoMove = useCallback(() => {
    if (isGameOver) return;
    stockfishRef.current?.stop();
    setIsAiThinking(false);
    setDrawOfferBy(null);

    if (config.mode === 'ai') {
      // Undo both AI reply and player's last move so it remains player's turn
      const currentTurn = engineRef.current.turn;
      if (currentTurn === config.playerColor) {
        engineRef.current.undo();
        engineRef.current.undo();
      } else {
        engineRef.current.undo();
      }
    } else {
      engineRef.current.undo();
    }

    setFen(engineRef.current.fen);
    play('button');
  }, [config.mode, config.playerColor, isGameOver, play]);

  const resign = useCallback(() => {
    if (isGameOver) return;
    stockfishRef.current?.stop();
    setIsAiThinking(false);
    const resigningColor: Color = config.mode === 'ai' ? config.playerColor : engineRef.current.turn;
    const winner: Exclude<GameResultOutcome, null> = resigningColor === 'w' ? 'black' : 'white';
    setManualOutcome({ outcome: winner, reason: 'resignation' });
    play('end');
    recordFinishedGame(winner, 'resignation', config);
  }, [config, isGameOver, play, recordFinishedGame]);

  const offerDraw = useCallback(() => {
    if (isGameOver) return;
    if (config.mode === 'ai') {
      // In AI mode, accept draw if material is roughly equal and >= 30 plies, else decline politely
      const histLen = engineRef.current.getMoveHistory().length;
      const matDiff = Math.abs(engineRef.current.getCapturedSummary().materialAdvantage);
      if (histLen >= 30 && matDiff <= 1) {
        stockfishRef.current?.stop();
        setIsAiThinking(false);
        setManualOutcome({ outcome: 'draw', reason: 'draw_agreement' });
        play('end');
        recordFinishedGame('draw', 'draw_agreement', config);
      } else {
        setDrawOfferBy(config.playerColor);
        setTimeout(() => setDrawOfferBy(null), 2200);
      }
      return;
    }
    setDrawOfferBy(engineRef.current.turn);
    play('button');
  }, [config, isGameOver, play, recordFinishedGame]);

  const acceptDraw = useCallback(() => {
    if (isGameOver) return;
    stockfishRef.current?.stop();
    setIsAiThinking(false);
    setDrawOfferBy(null);
    setManualOutcome({ outcome: 'draw', reason: 'draw_agreement' });
    play('end');
    recordFinishedGame('draw', 'draw_agreement', config);
  }, [config, isGameOver, play, recordFinishedGame]);

  const declineDraw = useCallback(() => {
    setDrawOfferBy(null);
    play('button');
  }, [play]);

  const stopAi = useCallback(() => {
    stockfishRef.current?.stop();
    setIsAiThinking(false);
  }, []);

  const importPosition = useCallback(
    (input: string): boolean => {
      stockfishRef.current?.stop();
      setIsAiThinking(false);
      const ok = engineRef.current.loadFen(input) || engineRef.current.loadPgn(input);
      if (ok) {
        setManualOutcome(null);
        recordedGameRef.current = false;
        setShowResultModal(false);
        setFen(engineRef.current.fen);
        play('start');
      }
      return ok;
    },
    [play]
  );

  return {
    config,
    fen,
    pgn: engineRef.current.pgn,
    status,
    moves,
    lastMove: lastMoveObj ? { from: lastMoveObj.from, to: lastMoveObj.to } : null,
    captured,
    flipped,
    setFlipped,
    isAiThinking,
    isGameOver,
    effectiveOutcome,
    effectiveReason,
    showResultModal,
    setShowResultModal,
    pendingPromotion,
    drawOfferBy,
    clock,
    handlePlayerMoveAttempt,
    confirmPromotion,
    cancelPromotion,
    startNewGame,
    restartGame,
    undoMove,
    resign,
    offerDraw,
    acceptDraw,
    declineDraw,
    stopAi,
    importPosition,
  };
}
