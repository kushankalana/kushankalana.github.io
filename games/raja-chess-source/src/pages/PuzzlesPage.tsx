import React, { useMemo, useRef, useState } from 'react';
import { Puzzle, Lightbulb, Eye, RotateCcw, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Square } from 'chess.js';
import { ChessGameEngine } from '../chess/gameEngine';
import type { ChessPuzzle, UserSettings } from '../chess/types';
import { CHESS_PUZZLES } from '../data/puzzles';
import { t } from '../services/i18n';
import { useSound } from '../hooks/useSound';
import { ChessBoard } from '../components/ChessBoard';

interface PuzzlesPageProps {
  settings: UserSettings;
  solvedPuzzles: string[];
  onSolvePuzzle: (puzzleId: string) => void;
}

type FilterCat = 'all' | ChessPuzzle['category'];

export const PuzzlesPage: React.FC<PuzzlesPageProps> = ({
  settings,
  solvedPuzzles,
  onSolvePuzzle,
}) => {
  const lang = settings.language;
  const { play } = useSound(settings.soundEnabled, settings.soundVolume);

  const [category, setCategory] = useState<FilterCat>('all');
  const [puzzleId, setPuzzleId] = useState<string>(CHESS_PUZZLES[0].id);

  const filtered = useMemo(
    () => (category === 'all' ? CHESS_PUZZLES : CHESS_PUZZLES.filter((p) => p.category === category)),
    [category]
  );

  const currentPuzzle = CHESS_PUZZLES.find((p) => p.id === puzzleId) ?? filtered[0];

  const engineRef = useRef<ChessGameEngine>(new ChessGameEngine(currentPuzzle.fen));
  const [fen, setFen] = useState<string>(currentPuzzle.fen);
  const [moveIdx, setMoveIdx] = useState<number>(0);
  const [status, setStatus] = useState<'playing' | 'wrong' | 'solved'>('playing');
  const [showHint, setShowHint] = useState<boolean>(false);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);

  const loadPuzzle = (puz: ChessPuzzle) => {
    setPuzzleId(puz.id);
    engineRef.current = new ChessGameEngine(puz.fen);
    setFen(puz.fen);
    setMoveIdx(0);
    setStatus('playing');
    setShowHint(false);
    setLastMove(null);
  };

  const handleCategoryChange = (cat: FilterCat) => {
    setCategory(cat);
    const list = cat === 'all' ? CHESS_PUZZLES : CHESS_PUZZLES.filter((p) => p.category === cat);
    if (list[0]) loadPuzzle(list[0]);
  };

  const expectedUci = currentPuzzle.solutionUci[moveIdx];
  const sideToMove = engineRef.current.turn;
  const initialSide = currentPuzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w';

  const handleMove = (from: Square, to: Square) => {
    if (status === 'solved' || !expectedUci) return;

    const attempt = `${from}${to}`;
    const expectedPrefix = expectedUci.slice(0, 4);

    if (attempt === expectedPrefix) {
      const moved = engineRef.current.makeUciMove(expectedUci);
      if (!moved) return;

      setFen(engineRef.current.fen);
      setLastMove({ from, to });
      setShowHint(false);

      const nextIdx = moveIdx + 1;
      if (nextIdx >= currentPuzzle.solutionUci.length) {
        setMoveIdx(nextIdx);
        setStatus('solved');
        play('checkmate');
        onSolvePuzzle(currentPuzzle.id);
      } else {
        setStatus('playing');
        play(moved.captured ? 'capture' : 'move');
        // Play opponent's forced reply automatically
        const replyUci = currentPuzzle.solutionUci[nextIdx];
        setTimeout(() => {
          const reply = engineRef.current.makeUciMove(replyUci);
          if (reply) {
            setFen(engineRef.current.fen);
            setLastMove({ from: reply.from, to: reply.to });
            const afterReply = nextIdx + 1;
            setMoveIdx(afterReply);
            if (afterReply >= currentPuzzle.solutionUci.length) {
              setStatus('solved');
              onSolvePuzzle(currentPuzzle.id);
            }
          }
        }, 450);
      }
    } else {
      setStatus('wrong');
      play('button');
    }
  };

  const revealSolution = () => {
    engineRef.current = new ChessGameEngine(currentPuzzle.fen);
    let last: { from: Square; to: Square } | null = null;
    for (const uci of currentPuzzle.solutionUci) {
      const m = engineRef.current.makeUciMove(uci);
      if (m) last = { from: m.from, to: m.to };
    }
    setFen(engineRef.current.fen);
    setLastMove(last);
    setMoveIdx(currentPuzzle.solutionUci.length);
    setStatus('solved');
    setShowHint(false);
  };

  const nextPuzzle = () => {
    const idx = filtered.findIndex((p) => p.id === currentPuzzle.id);
    const next = filtered[(idx + 1) % filtered.length];
    if (next) loadPuzzle(next);
  };

  const categories: Array<{ id: FilterCat; label: string }> = [
    { id: 'all', label: t(lang, 'allCategories') },
    { id: 'mate1', label: t(lang, 'catMate1') },
    { id: 'mate2', label: t(lang, 'catMate2') },
    { id: 'fork', label: t(lang, 'catFork') },
    { id: 'pin', label: t(lang, 'catPin') },
    { id: 'tactical', label: t(lang, 'catTactical') },
    { id: 'defense', label: t(lang, 'catDefense') },
  ];

  const hintSquares =
    showHint && expectedUci
      ? { from: expectedUci.slice(0, 2) as Square, to: expectedUci.slice(2, 4) as Square }
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold gold-gradient-text flex items-center gap-2.5">
            <Puzzle className="w-7 h-7 text-gold-400" />
            <span>{t(lang, 'puzzles')}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">{t(lang, 'puzzlesSubtitle')}</p>
        </div>

        <div className="rounded-xl bg-charcoal-900 border border-gold-500/30 px-4 py-2 text-sm font-semibold text-gold-300 self-start">
          {t(lang, 'solvedCount')}: {solvedPuzzles.length} / {CHESS_PUZZLES.length}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => handleCategoryChange(c.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-all ${
              category === c.id
                ? 'bg-gold-500 text-charcoal-950 border-gold-400'
                : 'bg-charcoal-900 text-slate-300 border-white/10 hover:border-gold-500/40'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Puzzle List */}
        <div className="lg:col-span-4 space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {filtered.map((puz) => {
            const active = puz.id === currentPuzzle.id;
            const solved = solvedPuzzles.includes(puz.id);
            return (
              <button
                key={puz.id}
                type="button"
                onClick={() => loadPuzzle(puz)}
                className={`w-full text-left rounded-xl p-3.5 border transition-all ${
                  active
                    ? 'bg-gold-500/15 border-gold-400 shadow-gold'
                    : 'bg-charcoal-900/80 border-white/10 hover:border-gold-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-semibold ${active ? 'text-gold-300' : 'text-slate-100'}`}>
                    {lang === 'si' ? puz.titleSi : puz.titleEn}
                  </span>
                  {solved && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
                <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                  <span className="uppercase">{puz.category}</span>
                  <span className="font-mono text-gold-300/90">ELO {puz.rating}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Puzzle Board & Controls */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-7">
            <ChessBoard
              fen={fen}
              boardTheme={settings.boardTheme}
              pieceStyle={settings.pieceStyle}
              flipped={initialSide === 'b'}
              showCoordinates={settings.showCoordinates}
              highlightLegalMoves={settings.highlightLegalMoves}
              disabled={status === 'solved'}
              lastMove={lastMove}
              hintSquares={hintSquares}
              kingInCheckSquare={engineRef.current.getStatus().kingInCheckSquare}
              onMove={handleMove}
            />
          </div>

          <div className="md:col-span-5 card-surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-lg bg-gold-500/15 border border-gold-500/35 px-2.5 py-1 text-xs font-mono font-bold text-gold-300">
                ELO {currentPuzzle.rating}
              </span>
              <span className="text-xs font-semibold text-slate-300">
                {sideToMove === 'w' ? t(lang, 'toMoveWhite') : t(lang, 'toMoveBlack')}
              </span>
            </div>

            <h2 className="text-lg font-bold text-slate-100">
              {lang === 'si' ? currentPuzzle.titleSi : currentPuzzle.titleEn}
            </h2>

            {showHint && status !== 'solved' && (
              <div className="rounded-xl bg-gold-500/10 border border-gold-500/35 p-3 text-xs text-gold-200 leading-relaxed">
                {lang === 'si' ? currentPuzzle.hintSi : currentPuzzle.hintEn}
              </div>
            )}

            {status === 'wrong' && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3 text-xs font-medium text-rose-300">
                {t(lang, 'wrongMoveTryAgain')}
              </div>
            )}

            {status === 'solved' && (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3 text-sm font-semibold text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>{t(lang, 'puzzleSolved')}</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed bg-charcoal-850 rounded-xl p-3 border border-white/10">
                  {lang === 'si' ? currentPuzzle.explanationSi : currentPuzzle.explanationEn}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {status !== 'solved' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="btn-secondary text-xs"
                  >
                    <Lightbulb className="w-4 h-4 text-gold-400" />
                    <span>{t(lang, 'showHint')}</span>
                  </button>
                  <button type="button" onClick={revealSolution} className="btn-secondary text-xs">
                    <Eye className="w-4 h-4" />
                    <span>{t(lang, 'showSolution')}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => loadPuzzle(currentPuzzle)}
                className="btn-secondary text-xs col-span-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t(lang, 'retryPuzzle')}</span>
              </button>
            </div>

            <button type="button" onClick={nextPuzzle} className="btn-gold w-full text-sm">
              <span>{t(lang, 'nextPuzzle')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
