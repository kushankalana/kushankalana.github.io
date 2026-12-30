import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { GameResultOutcome, GameTerminationReason, MoveRecord } from './types';

export interface GameStatus {
  isGameOver: boolean;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isThreefoldRepetition: boolean;
  isInsufficientMaterial: boolean;
  isFiftyMoveDraw: boolean;
  isDraw: boolean;
  turn: Color;
  outcome: GameResultOutcome;
  reason: GameTerminationReason;
  kingInCheckSquare: Square | null;
}

export interface CapturedSummary {
  whiteCaptured: PieceSymbol[]; // pieces White has captured (Black pieces)
  blackCaptured: PieceSymbol[]; // pieces Black has captured (White pieces)
  materialAdvantage: number; // positive = White leads, negative = Black leads
}

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const INITIAL_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

/**
 * Pure chess rules & state manager wrapping chess.js.
 * Guarantees 100% official FIDE chess rules with zero custom move-validation shortcuts.
 */
export class ChessGameEngine {
  private chess: Chess;

  constructor(fen?: string) {
    this.chess = fen ? new Chess(fen) : new Chess();
  }

  public get fen(): string {
    return this.chess.fen();
  }

  public get pgn(): string {
    return this.chess.pgn();
  }

  public get turn(): Color {
    return this.chess.turn();
  }

  public reset(): void {
    this.chess.reset();
  }

  public loadFen(fen: string): boolean {
    try {
      this.chess.load(fen);
      return true;
    } catch {
      return false;
    }
  }

  public loadPgn(pgn: string): boolean {
    try {
      this.chess.loadPgn(pgn);
      return true;
    } catch {
      return false;
    }
  }

  public getBoard() {
    return this.chess.board();
  }

  public getPiece(square: Square) {
    return this.chess.get(square);
  }

  public getLegalMovesForSquare(square: Square): Move[] {
    return this.chess.moves({ square, verbose: true });
  }

  public getAllLegalMoves(): Move[] {
    return this.chess.moves({ verbose: true });
  }

  public isPromotionMove(from: Square, to: Square): boolean {
    const moves = this.chess.moves({ square: from, verbose: true });
    return moves.some((m) => m.to === to && Boolean(m.promotion));
  }

  public makeMove(
    from: Square,
    to: Square,
    promotion?: Exclude<PieceSymbol, 'k' | 'p'>
  ): Move | null {
    try {
      const move = this.chess.move({
        from,
        to,
        promotion: promotion ?? (this.isPromotionMove(from, to) ? 'q' : undefined),
      });
      return move;
    } catch {
      return null;
    }
  }

  public makeUciMove(uci: string): Move | null {
    const cleaned = uci.trim().toLowerCase();
    if (cleaned.length < 4) return null;
    const from = cleaned.slice(0, 2) as Square;
    const to = cleaned.slice(2, 4) as Square;
    const promo = cleaned.length >= 5 ? (cleaned[4] as Exclude<PieceSymbol, 'k' | 'p'>) : undefined;
    return this.makeMove(from, to, promo);
  }

  public undo(): Move | null {
    return this.chess.undo();
  }

  public getLastMove(): Move | null {
    const hist = this.chess.history({ verbose: true });
    return hist.length > 0 ? hist[hist.length - 1] : null;
  }

  public getMoveHistory(): MoveRecord[] {
    const hist = this.chess.history({ verbose: true });
    return hist.map((m, idx) => ({
      san: m.san,
      from: m.from,
      to: m.to,
      color: m.color,
      piece: m.piece,
      captured: m.captured,
      promotion: m.promotion,
      fenAfter: m.after,
      moveNumber: Math.floor(idx / 2) + 1,
    }));
  }

  public findKingSquare(color: Color): Square | null {
    const board = this.chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = board[r][c];
        if (sq && sq.type === 'k' && sq.color === color) {
          return sq.square;
        }
      }
    }
    return null;
  }

  public getHalfMoveClock(): number {
    const parts = this.chess.fen().split(' ');
    return parts.length >= 5 ? Number.parseInt(parts[4], 10) || 0 : 0;
  }

  public getStatus(): GameStatus {
    const isCheck = this.chess.inCheck();
    const isCheckmate = this.chess.isCheckmate();
    const isStalemate = this.chess.isStalemate();
    const isThreefoldRepetition = this.chess.isThreefoldRepetition();
    const isInsufficientMaterial = this.chess.isInsufficientMaterial();
    const isFiftyMoveDraw = this.getHalfMoveClock() >= 100 && this.chess.isDraw();
    const isDraw = this.chess.isDraw();
    const isGameOver = this.chess.isGameOver();
    const turn = this.chess.turn();

    let outcome: GameResultOutcome = null;
    let reason: GameTerminationReason = null;

    if (isCheckmate) {
      outcome = turn === 'w' ? 'black' : 'white';
      reason = 'checkmate';
    } else if (isStalemate) {
      outcome = 'draw';
      reason = 'stalemate';
    } else if (isThreefoldRepetition) {
      outcome = 'draw';
      reason = 'threefold_repetition';
    } else if (isInsufficientMaterial) {
      outcome = 'draw';
      reason = 'insufficient_material';
    } else if (isFiftyMoveDraw || isDraw) {
      outcome = 'draw';
      reason = 'fifty_move_rule';
    }

    return {
      isGameOver,
      isCheck,
      isCheckmate,
      isStalemate,
      isThreefoldRepetition,
      isInsufficientMaterial,
      isFiftyMoveDraw,
      isDraw,
      turn,
      outcome,
      reason,
      kingInCheckSquare: isCheck ? this.findKingSquare(turn) : null,
    };
  }

  public getCapturedSummary(): CapturedSummary {
    const board = this.chess.board();
    const currentW: Record<Exclude<PieceSymbol, 'k'>, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };
    const currentB: Record<Exclude<PieceSymbol, 'k'>, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };

    let whiteMat = 0;
    let blackMat = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        if (!cell) continue;
        if (cell.color === 'w') {
          whiteMat += PIECE_VALUES[cell.type];
          if (cell.type !== 'k') currentW[cell.type]++;
        } else {
          blackMat += PIECE_VALUES[cell.type];
          if (cell.type !== 'k') currentB[cell.type]++;
        }
      }
    }

    const order: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];
    const whiteCaptured: PieceSymbol[] = [];
    const blackCaptured: PieceSymbol[] = [];

    for (const piece of order) {
      const lostByBlack = Math.max(0, INITIAL_COUNTS[piece] - currentB[piece]);
      const lostByWhite = Math.max(0, INITIAL_COUNTS[piece] - currentW[piece]);
      for (let i = 0; i < lostByBlack; i++) whiteCaptured.push(piece);
      for (let i = 0; i < lostByWhite; i++) blackCaptured.push(piece);
    }

    return {
      whiteCaptured,
      blackCaptured,
      materialAdvantage: whiteMat - blackMat,
    };
  }

  public clone(): ChessGameEngine {
    const copy = new ChessGameEngine();
    const pgn = this.chess.pgn();
    if (pgn) {
      copy.loadPgn(pgn);
    } else {
      copy.loadFen(this.chess.fen());
    }
    return copy;
  }
}
