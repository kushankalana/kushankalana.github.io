import React, { useState } from 'react';
import { Trophy, Handshake, RotateCcw, SlidersHorizontal, Copy, Check, X } from 'lucide-react';
import type { Color } from 'chess.js';
import type { GameMode, GameResultOutcome, GameTerminationReason, Language } from '../chess/types';
import { t, type TranslationKey } from '../services/i18n';

interface GameResultModalProps {
  outcome: Exclude<GameResultOutcome, null>;
  reason: Exclude<GameTerminationReason, null>;
  mode: GameMode;
  playerColor: Color;
  whiteName: string;
  blackName: string;
  movesCount: number;
  pgn: string;
  lang: Language;
  onPlayAgain: () => void;
  onNewSetup: () => void;
  onClose: () => void;
}

const REASON_KEY_MAP: Record<Exclude<GameTerminationReason, null>, TranslationKey> = {
  checkmate: 'reasonCheckmate',
  stalemate: 'reasonStalemate',
  threefold_repetition: 'reasonThreefold',
  fifty_move_rule: 'reasonFiftyMove',
  insufficient_material: 'reasonInsufficient',
  draw_agreement: 'reasonDrawAgreement',
  resignation: 'reasonResignation',
  timeout: 'reasonTimeout',
};

export const GameResultModal: React.FC<GameResultModalProps> = ({
  outcome,
  reason,
  mode,
  playerColor,
  whiteName,
  blackName,
  movesCount,
  pgn,
  lang,
  onPlayAgain,
  onNewSetup,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  let headline = t(lang, 'gameDraw');
  if (outcome === 'white') {
    headline =
      mode === 'ai'
        ? playerColor === 'w'
          ? t(lang, 'youWin')
          : t(lang, 'aiWins')
        : t(lang, 'whiteWins');
  } else if (outcome === 'black') {
    headline =
      mode === 'ai'
        ? playerColor === 'b'
          ? t(lang, 'youWin')
          : t(lang, 'aiWins')
        : t(lang, 'blackWins');
  }

  const handleCopyPgn = () => {
    if (!pgn) return;
    navigator.clipboard?.writeText(pgn).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-modal-title"
    >
      <div className="card-surface relative w-full max-w-md p-6 border-gold-500/40 shadow-gold animate-modal-in text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label={t(lang, 'close')}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400/25 to-gold-600/10 border border-gold-500/40">
          {outcome === 'draw' ? (
            <Handshake className="w-8 h-8 text-gold-300" />
          ) : (
            <Trophy className="w-8 h-8 text-gold-400" />
          )}
        </div>

        <h2 id="result-modal-title" className="text-2xl font-bold gold-gradient-text mb-1">
          {headline}
        </h2>
        <p className="text-sm text-slate-300 mb-5">{t(lang, REASON_KEY_MAP[reason])}</p>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-charcoal-850/90 border border-white/10 p-3.5 mb-5 text-left text-xs">
          <div>
            <span className="text-slate-400 block">{t(lang, 'white')}</span>
            <span className="font-semibold text-white truncate block">{whiteName}</span>
          </div>
          <div>
            <span className="text-slate-400 block">{t(lang, 'black')}</span>
            <span className="font-semibold text-white truncate block">{blackName}</span>
          </div>
          <div className="col-span-2 pt-2 border-t border-white/10 flex items-center justify-between text-slate-300">
            <span>
              {t(lang, 'movesLabel')}: <strong className="text-gold-300">{Math.ceil(movesCount / 2)}</strong>
            </span>
            {pgn && (
              <button
                type="button"
                onClick={handleCopyPgn}
                className="inline-flex items-center gap-1.5 text-gold-300 hover:text-gold-200 font-medium"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? t(lang, 'copied') : t(lang, 'copyPgn')}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onPlayAgain} className="btn-gold text-sm">
            <RotateCcw className="w-4 h-4" />
            {t(lang, 'playAgain')}
          </button>
          <button type="button" onClick={onNewSetup} className="btn-secondary text-sm">
            <SlidersHorizontal className="w-4 h-4" />
            {t(lang, 'newSetup')}
          </button>
        </div>
      </div>
    </div>
  );
};
