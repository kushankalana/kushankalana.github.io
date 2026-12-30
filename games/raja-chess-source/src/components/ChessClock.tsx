import React from 'react';
import { Clock, Cpu, User } from 'lucide-react';
import type { Color, PieceSymbol } from 'chess.js';
import type { PieceStyleId } from '../chess/types';
import { formatClockMs } from '../hooks/useChessClock';
import { ChessPiece } from './ChessPiece';

interface ChessClockProps {
  name: string;
  color: Color;
  isAI?: boolean;
  isActive: boolean;
  isThinking?: boolean;
  timeMs: number;
  isUnlimited: boolean;
  capturedPieces: PieceSymbol[];
  materialLead: number; // positive if this player leads
  pieceStyle: PieceStyleId;
}

export const ChessClock: React.FC<ChessClockProps> = ({
  name,
  color,
  isAI = false,
  isActive,
  isThinking = false,
  timeMs,
  isUnlimited,
  capturedPieces,
  materialLead,
  pieceStyle,
}) => {
  const isLowTime = !isUnlimited && timeMs > 0 && timeMs < 20_000;
  const capturedColor: Color = color === 'w' ? 'b' : 'w';

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 border transition-all duration-200 ${
        isActive
          ? 'bg-charcoal-800/95 border-gold-500/60 shadow-gold'
          : 'bg-charcoal-900/80 border-white/10 opacity-90'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
            color === 'w'
              ? 'bg-slate-100 text-charcoal-950 border-white/40'
              : 'bg-charcoal-950 text-gold-300 border-gold-500/40'
          }`}
        >
          {isAI ? <Cpu className="w-4 h-4" /> : <User className="w-4 h-4" />}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm sm:text-base text-slate-100 truncate">{name}</span>
            {isThinking && (
              <span className="inline-flex h-2 w-2 rounded-full bg-gold-400 animate-ping" aria-hidden="true" />
            )}
          </div>
          <div className="flex items-center gap-0.5 min-h-[18px] flex-wrap">
            {capturedPieces.slice(0, 14).map((p, idx) => (
              <div key={`${p}-${idx}`} className="w-3.5 h-3.5 -ml-0.5 first:ml-0">
                <ChessPiece type={p} color={capturedColor} styleId={pieceStyle} />
              </div>
            ))}
            {materialLead > 0 && (
              <span className="ml-1.5 text-[11px] font-bold text-gold-300">+{materialLead}</span>
            )}
          </div>
        </div>
      </div>

      <div
        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-base sm:text-lg font-bold tracking-tight shrink-0 border ${
          isLowTime && isActive
            ? 'bg-rose-950/90 text-rose-300 border-rose-500/60 animate-pulse'
            : isActive
            ? 'bg-charcoal-950 text-gold-300 border-gold-500/50'
            : 'bg-charcoal-950/70 text-slate-400 border-white/10'
        }`}
        aria-label={`Clock for ${name}: ${isUnlimited ? 'Unlimited' : formatClockMs(timeMs)}`}
      >
        <Clock className="w-4 h-4 opacity-75" />
        <span>{isUnlimited ? '∞' : formatClockMs(timeMs)}</span>
      </div>
    </div>
  );
};
