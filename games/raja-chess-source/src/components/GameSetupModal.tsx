import React, { useState } from 'react';
import { Cpu, Users, X, Clock, Play } from 'lucide-react';
import type { Color } from 'chess.js';
import type { DifficultyLevel, GameConfig, GameMode, Language, TimeControl } from '../chess/types';
import { DIFFICULTY_LIST } from '../engine/difficulty';
import { TIME_CONTROLS, createCustomTimeControl } from '../data/timeControls';
import { t } from '../services/i18n';

interface GameSetupModalProps {
  initialMode?: GameMode;
  lang: Language;
  onStart: (config: GameConfig) => void;
  onClose: () => void;
}

export const GameSetupModal: React.FC<GameSetupModalProps> = ({
  initialMode = 'ai',
  lang,
  onStart,
  onClose,
}) => {
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [sideChoice, setSideChoice] = useState<'w' | 'b' | 'random'>('w');
  const [selectedTimeId, setSelectedTimeId] = useState<string>('rapid-10-0');
  const [useCustomTime, setUseCustomTime] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(10);
  const [customIncrement, setCustomIncrement] = useState(5);

  const [whiteName, setWhiteName] = useState(lang === 'si' ? 'ක්‍රීඩකයා 1' : 'Player 1');
  const [blackName, setBlackName] = useState(lang === 'si' ? 'ක්‍රීඩකයා 2' : 'Player 2');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const playerColor: Color =
      sideChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : sideChoice;

    const timeControl: TimeControl = useCustomTime
      ? createCustomTimeControl(customMinutes, customIncrement)
      : TIME_CONTROLS.find((tc) => tc.id === selectedTimeId) ?? TIME_CONTROLS[4];

    const diffPreset = DIFFICULTY_LIST.find((d) => d.id === difficulty)!;
    const aiLabel = `Stockfish (${lang === 'si' ? diffPreset.labelSi : diffPreset.labelEn})`;
    const humanLabel = lang === 'si' ? 'ඔබ' : 'You';

    const finalWhite =
      mode === 'ai'
        ? playerColor === 'w'
          ? humanLabel
          : aiLabel
        : whiteName.trim() || (lang === 'si' ? 'සුදු' : 'White');

    const finalBlack =
      mode === 'ai'
        ? playerColor === 'b'
          ? humanLabel
          : aiLabel
        : blackName.trim() || (lang === 'si' ? 'කළු' : 'Black');

    onStart({
      mode,
      difficulty,
      playerColor,
      whiteName: finalWhite,
      blackName: finalBlack,
      timeControl,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="card-surface relative w-full max-w-xl p-6 border-gold-500/40 shadow-gold animate-modal-in my-auto space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 id="setup-modal-title" className="text-xl font-bold gold-gradient-text">
            {t(lang, 'newGame')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`flex items-center justify-center gap-2 rounded-xl p-3.5 border text-sm font-semibold transition-all ${
              mode === 'ai'
                ? 'bg-gold-500/20 border-gold-400 text-gold-300'
                : 'bg-charcoal-850 border-white/10 text-slate-300 hover:border-white/25'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>{t(lang, 'playAI')}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('local')}
            className={`flex items-center justify-center gap-2 rounded-xl p-3.5 border text-sm font-semibold transition-all ${
              mode === 'local'
                ? 'bg-gold-500/20 border-gold-400 text-gold-300'
                : 'bg-charcoal-850 border-white/10 text-slate-300 hover:border-white/25'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{t(lang, 'twoPlayer')}</span>
          </button>
        </div>

        {/* AI Options */}
        {mode === 'ai' ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {t(lang, 'difficulty')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {DIFFICULTY_LIST.map((d) => {
                  const active = difficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`rounded-xl p-2.5 border text-center transition-all ${
                        active
                          ? 'bg-gold-500/20 border-gold-400 text-gold-300'
                          : 'bg-charcoal-850 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold">{lang === 'si' ? d.labelSi : d.labelEn}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">~{d.eloEstimate}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {t(lang, 'playAs')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['w', 'random', 'b'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setSideChoice(side)}
                    className={`rounded-xl py-2.5 px-3 border text-xs font-semibold transition-all ${
                      sideChoice === side
                        ? 'bg-gold-500/20 border-gold-400 text-gold-300'
                        : 'bg-charcoal-850 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {side === 'w' ? t(lang, 'white') : side === 'b' ? t(lang, 'black') : t(lang, 'random')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Two Player Names */
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t(lang, 'whitePlayer')}
              </label>
              <input
                type="text"
                value={whiteName}
                onChange={(e) => setWhiteName(e.target.value)}
                maxLength={28}
                className="w-full rounded-xl bg-charcoal-850 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-gold-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t(lang, 'blackPlayer')}
              </label>
              <input
                type="text"
                value={blackName}
                onChange={(e) => setBlackName(e.target.value)}
                maxLength={28}
                className="w-full rounded-xl bg-charcoal-850 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-gold-400"
              />
            </div>
          </div>
        )}

        {/* Time Control */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Clock className="w-3.5 h-3.5 text-gold-400" />
              {t(lang, 'timeControl')}
            </label>
            <button
              type="button"
              onClick={() => setUseCustomTime((v) => !v)}
              className="text-xs font-medium text-gold-300 hover:text-gold-200"
            >
              {useCustomTime ? t(lang, 'timeControl') : t(lang, 'customTime')}
            </button>
          </div>

          {!useCustomTime ? (
            <div className="grid grid-cols-4 gap-2">
              {TIME_CONTROLS.map((tc) => {
                const active = selectedTimeId === tc.id;
                return (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() => setSelectedTimeId(tc.id)}
                    className={`rounded-xl py-2 px-2 border text-center transition-all ${
                      active
                        ? 'bg-gold-500/20 border-gold-400 text-gold-300'
                        : 'bg-charcoal-850 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-mono text-sm font-bold">{tc.label}</div>
                    <div className="text-[10px] text-slate-400">{t(lang, tc.category === 'custom' ? 'customTime' : tc.category)}</div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-charcoal-850 border border-white/10 p-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">{t(lang, 'minutes')}</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value))}
                  className="w-full rounded-lg bg-charcoal-950 border border-white/15 px-3 py-2 text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">{t(lang, 'incrementSec')}</label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={customIncrement}
                  onChange={(e) => setCustomIncrement(Number(e.target.value))}
                  className="w-full rounded-lg bg-charcoal-950 border border-white/15 px-3 py-2 text-sm font-mono text-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary text-sm">
            {t(lang, 'cancel')}
          </button>
          <button type="submit" className="btn-gold text-sm">
            <Play className="w-4 h-4 fill-current" />
            {t(lang, 'startGame')}
          </button>
        </div>
      </form>
    </div>
  );
};
