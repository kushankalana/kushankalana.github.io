import { describe, it, expect } from 'vitest';
import { ChessGameEngine } from '../src/chess/gameEngine';

describe('ChessGameEngine — Complete FIDE Chess Rules', () => {
  it('initializes with standard starting position and 20 legal opening moves', () => {
    const engine = new ChessGameEngine();
    expect(engine.fen).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(engine.turn).toBe('w');
    expect(engine.getAllLegalMoves().length).toBe(20);
  });

  it('permits legal moves and rejects illegal moves', () => {
    const engine = new ChessGameEngine();
    expect(engine.makeMove('e2', 'e4')).not.toBeNull();
    // White cannot move again on Black's turn
    expect(engine.makeMove('d2', 'd4')).toBeNull();
    // Illegal jump for rook
    expect(engine.makeMove('a8', 'a5')).toBeNull();
    expect(engine.turn).toBe('b');
  });

  it('detects check and forbids leaving the king in check', () => {
    const engine = new ChessGameEngine('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1');
    expect(engine.getStatus().isCheck).toBe(true);
    expect(engine.getStatus().kingInCheckSquare).toBe('e8');
    // King cannot step to e7 because e2 Rook still checks the e-file
    expect(engine.makeMove('e8', 'e7')).toBeNull();
    // King can escape to d8
    expect(engine.makeMove('e8', 'd8')).not.toBeNull();
    expect(engine.getStatus().isCheck).toBe(false);
  });

  it("detects checkmate (Fool's Mate)", () => {
    const engine = new ChessGameEngine();
    engine.makeMove('f2', 'f3');
    engine.makeMove('e7', 'e5');
    engine.makeMove('g2', 'g4');
    engine.makeMove('d8', 'h4');

    const status = engine.getStatus();
    expect(status.isCheckmate).toBe(true);
    expect(status.isGameOver).toBe(true);
    expect(status.outcome).toBe('black');
    expect(status.reason).toBe('checkmate');
  });

  it('detects stalemate as a draw', () => {
    const engine = new ChessGameEngine('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    const status = engine.getStatus();
    expect(status.isStalemate).toBe(true);
    expect(status.isDraw).toBe(true);
    expect(status.outcome).toBe('draw');
    expect(status.reason).toBe('stalemate');
  });

  it('supports kingside and queenside castling', () => {
    const kingside = new ChessGameEngine('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const moveK = kingside.makeMove('e1', 'g1');
    expect(moveK?.san).toBe('O-O');
    expect(kingside.getPiece('f1')?.type).toBe('r');

    const queenside = new ChessGameEngine('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const moveQ = queenside.makeMove('e1', 'c1');
    expect(moveQ?.san).toBe('O-O-O');
    expect(queenside.getPiece('d1')?.type).toBe('r');
  });

  it('supports en passant capture', () => {
    const engine = new ChessGameEngine('rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
    const move = engine.makeMove('e5', 'd6');
    expect(move).not.toBeNull();
    expect(move?.flags).toContain('e');
    expect(engine.getPiece('d5')).toBeUndefined();
  });

  it('supports pawn promotion to Queen, Rook, Bishop, and Knight', () => {
    const promoPieces = ['q', 'r', 'b', 'n'] as const;
    for (const promo of promoPieces) {
      const engine = new ChessGameEngine('8/4P2k/8/8/8/8/8/4K3 w - - 0 1');
      expect(engine.isPromotionMove('e7', 'e8')).toBe(true);
      const m = engine.makeMove('e7', 'e8', promo);
      expect(m?.promotion).toBe(promo);
      expect(engine.getPiece('e8')?.type).toBe(promo);
    }
  });

  it('detects threefold repetition draw', () => {
    const engine = new ChessGameEngine();
    const cycle = [
      ['g1', 'f3'],
      ['g8', 'f6'],
      ['f3', 'g1'],
      ['f6', 'g8'],
    ] as const;

    // Repeat cycle twice (initial + 2 repeats = 3 occurrences)
    for (let i = 0; i < 2; i++) {
      for (const [from, to] of cycle) {
        engine.makeMove(from, to);
      }
    }

    const status = engine.getStatus();
    expect(status.isThreefoldRepetition).toBe(true);
    expect(status.outcome).toBe('draw');
    expect(status.reason).toBe('threefold_repetition');
  });

  it('detects fifty-move draw rule', () => {
    const engine = new ChessGameEngine('4k3/8/8/8/8/8/4R3/4K3 w - - 100 60');
    const status = engine.getStatus();
    expect(status.isFiftyMoveDraw).toBe(true);
    expect(status.outcome).toBe('draw');
  });

  it('detects insufficient material draw (K vs K and K+N vs K)', () => {
    const kvsk = new ChessGameEngine('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(kvsk.getStatus().isInsufficientMaterial).toBe(true);

    const knvsk = new ChessGameEngine('4k3/8/8/8/8/5N2/8/4K3 w - - 0 1');
    expect(knvsk.getStatus().isInsufficientMaterial).toBe(true);
  });

  it('supports undo and FEN/PGN export & import', () => {
    const engine = new ChessGameEngine();
    engine.makeMove('e2', 'e4');
    engine.makeMove('e7', 'e5');
    expect(engine.getMoveHistory().length).toBe(2);

    const pgn = engine.pgn;
    const restored = new ChessGameEngine();
    expect(restored.loadPgn(pgn)).toBe(true);
    expect(restored.fen).toBe(engine.fen);

    engine.undo();
    expect(engine.getMoveHistory().length).toBe(1);
    expect(engine.turn).toBe('b');
  });
});
