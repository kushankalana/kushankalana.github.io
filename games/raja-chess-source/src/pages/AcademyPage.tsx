import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, GraduationCap, RotateCcw, ArrowRight, Lightbulb } from 'lucide-react';
import type { Square } from 'chess.js';
import { ChessGameEngine } from '../chess/gameEngine';
import type { ChessLesson, UserSettings } from '../chess/types';
import { CHESS_LESSONS } from '../data/lessons';
import { t } from '../services/i18n';
import { useSound } from '../hooks/useSound';
import { ChessBoard } from '../components/ChessBoard';

interface AcademyPageProps {
  settings: UserSettings;
  completedLessons: string[];
  onCompleteLesson: (lessonId: string) => void;
}

export const AcademyPage: React.FC<AcademyPageProps> = ({
  settings,
  completedLessons,
  onCompleteLesson,
}) => {
  const lang = settings.language;
  const { play } = useSound(settings.soundEnabled, settings.soundVolume);

  const [tab, setTab] = useState<'beginner' | 'tactics'>('beginner');
  const [selectedId, setSelectedId] = useState<string>(CHESS_LESSONS[0].id);

  const filteredLessons = useMemo(
    () => CHESS_LESSONS.filter((l) => l.category === tab),
    [tab]
  );

  const currentLesson: ChessLesson =
    CHESS_LESSONS.find((l) => l.id === selectedId) ?? filteredLessons[0];

  const engineRef = useRef<ChessGameEngine>(new ChessGameEngine(currentLesson.fen));
  const [fen, setFen] = useState<string>(currentLesson.fen);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong' | 'done'>('idle');
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);

  const loadLesson = (lesson: ChessLesson) => {
    setSelectedId(lesson.id);
    engineRef.current = new ChessGameEngine(lesson.fen);
    setFen(lesson.fen);
    setStepIdx(0);
    setFeedback('idle');
    setLastMove(null);
    setShowHint(false);
  };

  const handleTabChange = (nextTab: 'beginner' | 'tactics') => {
    setTab(nextTab);
    const first = CHESS_LESSONS.find((l) => l.category === nextTab);
    if (first) loadLesson(first);
  };

  const expectedStep = currentLesson.steps[stepIdx];

  const handleMove = (from: Square, to: Square) => {
    if (feedback === 'done' || !expectedStep) return;

    const uciAttempt = `${from}${to}`;
    const expectedPrefix = expectedStep.uci.slice(0, 4);

    if (uciAttempt === expectedPrefix) {
      const moved = engineRef.current.makeUciMove(expectedStep.uci);
      if (!moved) return;

      setFen(engineRef.current.fen);
      setLastMove({ from, to });
      setShowHint(false);

      const nextIndex = stepIdx + 1;
      if (nextIndex >= currentLesson.steps.length) {
        setStepIdx(nextIndex);
        setFeedback('done');
        play('checkmate');
        onCompleteLesson(currentLesson.id);
      } else {
        setFeedback('correct');
        play('move');
        const nextStep = currentLesson.steps[nextIndex];
        if (nextStep.autoPlay) {
          setTimeout(() => {
            const reply = engineRef.current.makeUciMove(nextStep.uci);
            if (reply) {
              setFen(engineRef.current.fen);
              setLastMove({ from: reply.from, to: reply.to });
              const afterReply = nextIndex + 1;
              setStepIdx(afterReply);
              if (afterReply >= currentLesson.steps.length) {
                setFeedback('done');
                onCompleteLesson(currentLesson.id);
              } else {
                setFeedback('idle');
              }
            }
          }, 480);
        } else {
          setStepIdx(nextIndex);
        }
      }
    } else {
      setFeedback('wrong');
      play('button');
    }
  };

  const handleNextLesson = () => {
    const idx = CHESS_LESSONS.findIndex((l) => l.id === currentLesson.id);
    const next = CHESS_LESSONS[(idx + 1) % CHESS_LESSONS.length];
    setTab(next.category);
    loadLesson(next);
  };

  const hintSquares =
    showHint && expectedStep
      ? {
          from: expectedStep.uci.slice(0, 2) as Square,
          to: expectedStep.uci.slice(2, 4) as Square,
        }
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold gold-gradient-text flex items-center gap-2.5">
            <GraduationCap className="w-7 h-7 text-gold-400" />
            <span>{t(lang, 'academy')}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">{t(lang, 'academySubtitle')}</p>
        </div>

        <div className="inline-flex rounded-xl bg-charcoal-900 border border-white/10 p-1 self-start">
          <button
            type="button"
            onClick={() => handleTabChange('beginner')}
            className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              tab === 'beginner' ? 'bg-gold-500 text-charcoal-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t(lang, 'beginnerLessons')} (8)
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('tactics')}
            className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              tab === 'tactics' ? 'bg-gold-500 text-charcoal-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t(lang, 'tacticalLessons')} (7)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lesson List */}
        <div className="lg:col-span-4 space-y-2 max-h-[540px] overflow-y-auto pr-1">
          {filteredLessons.map((lesson) => {
            const active = lesson.id === currentLesson.id;
            const done = completedLessons.includes(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => loadLesson(lesson)}
                className={`w-full text-left rounded-xl p-3.5 border transition-all ${
                  active
                    ? 'bg-gold-500/15 border-gold-400 shadow-gold'
                    : 'bg-charcoal-900/80 border-white/10 hover:border-gold-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className={`text-sm font-semibold ${active ? 'text-gold-300' : 'text-slate-100'}`}>
                    {lang === 'si' ? lesson.titleSi : lesson.titleEn}
                  </h3>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                </div>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                  {lang === 'si' ? lesson.summarySi : lesson.summaryEn}
                </p>
              </button>
            );
          })}
        </div>

        {/* Interactive Lesson Arena */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-7">
            <ChessBoard
              fen={fen}
              boardTheme={settings.boardTheme}
              pieceStyle={settings.pieceStyle}
              flipped={currentLesson.playerColor === 'b'}
              showCoordinates={settings.showCoordinates}
              highlightLegalMoves={settings.highlightLegalMoves}
              disabled={feedback === 'done'}
              lastMove={lastMove}
              hintSquares={hintSquares}
              onMove={handleMove}
            />
          </div>

          <div className="md:col-span-5 card-surface p-5 space-y-4">
            <h2 className="text-lg font-bold text-gold-300">
              {lang === 'si' ? currentLesson.titleSi : currentLesson.titleEn}
            </h2>

            <p className="text-sm text-slate-200 leading-relaxed">
              {lang === 'si' ? currentLesson.explanationSi : currentLesson.explanationEn}
            </p>

            {/* Step prompt */}
            {expectedStep && feedback !== 'done' && (
              <div className="rounded-xl bg-charcoal-850 border border-gold-500/30 p-3.5 text-sm text-gold-200">
                {lang === 'si' ? expectedStep.promptSi : expectedStep.promptEn}
              </div>
            )}

            {/* Feedback Banner */}
            {feedback === 'wrong' && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3 text-xs font-medium text-rose-300">
                {t(lang, 'wrongMoveTryAgain')}
              </div>
            )}
            {feedback === 'done' && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3.5 text-sm font-semibold text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{t(lang, 'lessonCompleteMsg')}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {feedback !== 'done' && (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="btn-secondary text-xs flex-1"
                >
                  <Lightbulb className="w-4 h-4 text-gold-400" />
                  <span>{t(lang, 'showHint')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => loadLesson(currentLesson)}
                className="btn-secondary text-xs flex-1"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t(lang, 'resetLesson')}</span>
              </button>
            </div>

            {feedback === 'done' && (
              <button type="button" onClick={handleNextLesson} className="btn-gold w-full text-sm">
                <span>{t(lang, 'nextLesson')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
