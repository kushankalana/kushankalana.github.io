import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import type { Language, PieceStyleId } from '../chess/types';
import { t } from '../services/i18n';
import { ChessPiece } from './ChessPiece';

type PromoPiece = Exclude<PieceSymbol, 'k' | 'p'>;

interface PromotionModalProps {
  color: Color;
  pieceStyle: PieceStyleId;
  lang: Language;
  onSelect: (piece: PromoPiece) => void;
  onCancel: () => void;
}

const OPTIONS: { piece: PromoPiece; key: 'queen' | 'rook' | 'bishop' | 'knight' }[] = [
  { piece: 'q', key: 'queen' },
  { piece: 'r', key: 'rook' },
  { piece: 'b', key: 'bishop' },
  { piece: 'n', key: 'knight' },
];

export const PromotionModal: React.FC<PromotionModalProps> = ({
  color,
  pieceStyle,
  lang,
  onSelect,
  onCancel,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-modal-title"
    >
      <div className="card-surface w-full max-w-sm p-6 border-gold-500/40 shadow-gold animate-modal-in">
        <h2 id="promo-modal-title" className="text-lg font-bold text-center text-gold-300 mb-4">
          {t(lang, 'choosePromotion')}
        </h2>
        <div className="grid grid-cols-4 gap-3 mb-4">
          {OPTIONS.map(({ piece, key }) => (
            <button
              key={piece}
              type="button"
              onClick={() => onSelect(piece)}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-charcoal-800 border border-white/10 p-3 hover:border-gold-400 hover:bg-charcoal-700 transition-all"
            >
              <div className="w-12 h-12">
                <ChessPiece type={piece} color={color} styleId={pieceStyle} />
              </div>
              <span className="text-xs font-medium text-slate-200">{t(lang, key)}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={onCancel} className="btn-secondary w-full text-sm">
          {t(lang, 'cancel')}
        </button>
      </div>
    </div>
  );
};
