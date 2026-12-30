import { Chess, type Move, type PieceSymbol } from 'chess.js';
import type { DifficultyLevel } from '../chess/types';
import { DIFFICULTY_PRESETS } from './difficulty';

const PIECE_SCORE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const CENTER_SQUARES = new Set(['d4', 'e4', 'd5', 'e5', 'c4', 'f4', 'c5', 'f5']);

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      let val = PIECE_SCORE[piece.type];
      if (CENTER_SQUARES.has(piece.square)) val += 18;
      if (piece.type === 'p') {
        const advancement = piece.color === 'w' ? 6 - r : r - 1;
        val += advancement * 8;
      }
      score += piece.color === 'w' ? val : -val;
    }
  }
  return score;
}

/**
 * Deterministic alpha-beta minimax search used ONLY as an emergency fallback
 * when Web Workers are unavailable (e.g., jsdom unit test environments or restricted browsers).
 */
export function computeFallbackBestMove(fen: string, difficulty: DifficultyLevel): string | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  const maximizing = chess.turn() === 'w';
  const depth = difficulty === 'beginner' ? 1 : difficulty === 'easy' ? 2 : 3;

  // Order captures and checks first for better alpha-beta pruning
  moves.sort((a, b) => {
    const aScore = (a.captured ? PIECE_SCORE[a.captured] : 0) + (a.san.includes('+') ? 60 : 0);
    const bScore = (b.captured ? PIECE_SCORE[b.captured] : 0) + (b.san.includes('+') ? 60 : 0);
    return bScore - aScore;
  });

  const minimax = (d: number, alpha: number, beta: number, isMax: boolean): number => {
    if (d === 0 || chess.isGameOver()) {
      return evaluateBoard(chess);
    }
    const legal = chess.moves({ verbose: true });
    if (isMax) {
      let best = -Infinity;
      for (const m of legal) {
        chess.move(m);
        const val = minimax(d - 1, alpha, beta, false);
        chess.undo();
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of legal) {
        chess.move(m);
        const val = minimax(d - 1, alpha, beta, true);
        chess.undo();
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    }
  };

  let bestMove: Move = moves[0];
  let bestVal = maximizing ? -Infinity : Infinity;

  for (const m of moves) {
    chess.move(m);
    const val = minimax(depth - 1, -Infinity, Infinity, !maximizing);
    chess.undo();
    if (maximizing ? val > bestVal : val < bestVal) {
      bestVal = val;
      bestMove = m;
    }
  }

  return `${bestMove.from}${bestMove.to}${bestMove.promotion ?? ''}`;
}

export class StockfishController {
  private worker: Worker | null = null;
  private ready = false;
  private readyResolvers: Array<() => void> = [];
  private activeRequest: {
    id: number;
    resolve: (uci: string | null) => void;
    timeoutHandle: ReturnType<typeof setTimeout>;
  } | null = null;
  private requestCounter = 0;
  private initFailed = false;

  private getWorkerUrl(): string {
    const base =
      typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
        ? import.meta.env.BASE_URL
        : './';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    const supportsWasm = typeof WebAssembly === 'object';
    return `${normalizedBase}stockfish/${supportsWasm ? 'stockfish.wasm.js' : 'stockfish.js'}`;
  }

  public async init(): Promise<boolean> {
    if (this.ready && this.worker) return true;
    if (this.initFailed || typeof Worker === 'undefined') {
      this.initFailed = true;
      return false;
    }

    return new Promise<boolean>((resolve) => {
      try {
        const worker = new Worker(this.getWorkerUrl());
        this.worker = worker;

        const initTimeout = setTimeout(() => {
          if (!this.ready) {
            this.initFailed = true;
            this.terminate();
            resolve(false);
          }
        }, 6000);

        worker.onmessage = (event: MessageEvent<string>) => {
          const line = typeof event.data === 'string' ? event.data : String(event.data ?? '');

          if (line.includes('uciok')) {
            worker.postMessage('isready');
            return;
          }

          if (line.includes('readyok')) {
            clearTimeout(initTimeout);
            this.ready = true;
            const resolvers = this.readyResolvers.splice(0);
            resolvers.forEach((fn) => fn());
            resolve(true);
            return;
          }

          if (line.startsWith('bestmove')) {
            const parts = line.trim().split(/\s+/);
            const bestMove = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
            if (this.activeRequest) {
              const req = this.activeRequest;
              this.activeRequest = null;
              clearTimeout(req.timeoutHandle);
              req.resolve(bestMove);
            }
          }
        };

        worker.onerror = () => {
          clearTimeout(initTimeout);
          this.initFailed = true;
          this.terminate();
          resolve(false);
        };

        worker.postMessage('uci');
      } catch {
        this.initFailed = true;
        resolve(false);
      }
    });
  }

  public stop(): void {
    if (this.activeRequest) {
      clearTimeout(this.activeRequest.timeoutHandle);
      const req = this.activeRequest;
      this.activeRequest = null;
      req.resolve(null);
    }
    if (this.worker && this.ready) {
      this.worker.postMessage('stop');
    }
  }

  public async getBestMove(fen: string, difficulty: DifficultyLevel): Promise<string | null> {
    this.stop();

    const preset = DIFFICULTY_PRESETS[difficulty];
    const startTime = Date.now();
    const requestId = ++this.requestCounter;

    const isReady = await this.init();

    let uciMove: string | null = null;

    if (isReady && this.worker) {
      uciMove = await new Promise<string | null>((resolve) => {
        const timeoutHandle = setTimeout(() => {
          if (this.activeRequest?.id === requestId) {
            this.activeRequest = null;
            this.worker?.postMessage('stop');
            resolve(computeFallbackBestMove(fen, difficulty));
          }
        }, Math.max(4500, preset.moveTimeMs * 3));

        this.activeRequest = { id: requestId, resolve, timeoutHandle };

        this.worker!.postMessage(`setoption name Skill Level value ${preset.skillLevel}`);
        this.worker!.postMessage(`position fen ${fen}`);
        this.worker!.postMessage(`go depth ${preset.depth} movetime ${preset.moveTimeMs}`);
      });
    } else {
      uciMove = computeFallbackBestMove(fen, difficulty);
    }

    // Check if cancelled while thinking
    if (requestId !== this.requestCounter) {
      return null;
    }

    // Ensure natural feel without unnecessarily slowing gameplay
    const elapsed = Date.now() - startTime;
    const remainingDelay = Math.max(0, preset.minDelayMs - elapsed);
    if (remainingDelay > 0 && uciMove) {
      await new Promise((r) => setTimeout(r, remainingDelay));
    }

    if (requestId !== this.requestCounter) {
      return null;
    }

    // Final safety guarantee: validate move legality against chess.js
    if (uciMove) {
      const verifier = new Chess(fen);
      try {
        const from = uciMove.slice(0, 2);
        const to = uciMove.slice(2, 4);
        const promotion = uciMove.length >= 5 ? uciMove[4] : undefined;
        const ok = verifier.move({ from, to, promotion });
        if (ok) return uciMove;
      } catch {
        // Fallback if engine returned stale move
      }
    }

    return computeFallbackBestMove(fen, difficulty);
  }

  public terminate(): void {
    this.stop();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.ready = false;
  }
}
