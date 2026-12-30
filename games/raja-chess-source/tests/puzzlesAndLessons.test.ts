import { describe, it, expect } from 'vitest';
import { ChessGameEngine } from '../src/chess/gameEngine';
import { CHESS_LESSONS } from '../src/data/lessons';
import { CHESS_PUZZLES } from '../src/data/puzzles';

describe('Chess Academy Lessons — Verified Legal Positions & Sequences', () => {
  for (const lesson of CHESS_LESSONS) {
    it(`lesson "${lesson.id}" has valid FEN and 100% legal move sequence`, () => {
      const engine = new ChessGameEngine();
      expect(engine.loadFen(lesson.fen)).toBe(true);
      expect(lesson.steps.length).toBeGreaterThan(0);

      for (const step of lesson.steps) {
        const move = engine.makeUciMove(step.uci);
        expect(move, `Invalid move ${step.uci} in lesson ${lesson.id}`).not.toBeNull();
      }
    });
  }
});

describe('Daily Chess Puzzles — Verified Legal Positions & Solutions', () => {
  for (const puzzle of CHESS_PUZZLES) {
    it(`puzzle "${puzzle.id}" (${puzzle.category}) has valid FEN and legal solution`, () => {
      const engine = new ChessGameEngine();
      expect(engine.loadFen(puzzle.fen)).toBe(true);
      expect(puzzle.solutionUci.length).toBeGreaterThan(0);

      for (const uci of puzzle.solutionUci) {
        const move = engine.makeUciMove(uci);
        expect(move, `Invalid solution move ${uci} in puzzle ${puzzle.id}`).not.toBeNull();
      }

      if (puzzle.category === 'mate1' || puzzle.category === 'mate2') {
        expect(
          engine.getStatus().isCheckmate,
          `Mate puzzle ${puzzle.id} must end in checkmate`
        ).toBe(true);
      }
    });
  }
});
