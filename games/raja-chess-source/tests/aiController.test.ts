import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { DIFFICULTY_LIST } from '../src/engine/difficulty';
import { StockfishController, computeFallbackBestMove } from '../src/engine/stockfishWorker';

describe('AI Engine & Stockfish Controller', () => {
  it('defines all 5 calibrated difficulty tiers in ascending skill order', () => {
    expect(DIFFICULTY_LIST.map((d) => d.id)).toEqual([
      'beginner',
      'easy',
      'medium',
      'hard',
      'expert',
    ]);
    for (let i = 1; i < DIFFICULTY_LIST.length; i++) {
      expect(DIFFICULTY_LIST[i].skillLevel).toBeGreaterThan(DIFFICULTY_LIST[i - 1].skillLevel);
    }
  });

  it('finds a winning checkmate in one move', () => {
    const mateInOneFen = '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1';
    const best = computeFallbackBestMove(mateInOneFen, 'medium');
    expect(best).toBe('e1e8');
  });

  it('always returns a legal move via StockfishController and handles stop() safely', async () => {
    const controller = new StockfishController();
    const startFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const move = await controller.getBestMove(startFen, 'beginner');

    expect(move).not.toBeNull();
    const verifier = new Chess(startFen);
    const applied = verifier.move({
      from: move!.slice(0, 2),
      to: move!.slice(2, 4),
      promotion: move!.length >= 5 ? move![4] : undefined,
    });
    expect(applied).not.toBeNull();

    controller.stop();
    controller.terminate();
  });

  it('returns null gracefully on terminal checkmate position', async () => {
    const checkmateFen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    const controller = new StockfishController();
    const move = await controller.getBestMove(checkmateFen, 'medium');
    expect(move).toBeNull();
    controller.terminate();
  });
});
