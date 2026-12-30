import React, { useEffect } from 'react';
import {
  Undo2,
  FlipVertical2,
  Flag,
  Handshake,
  RotateCcw,
  SlidersHorizontal,
  Pause,
  Play,
  Square as StopIcon,
  AlertTriangle,
  Cpu,
} from 'lucide-react';
import type { UserSettings } from '../chess/types';
import type { useChessGame } from '../hooks/useChessGame';
import { t } from '../services/i18n';
import { ChessBoard } from '../components/ChessBoard';
import { ChessClock } from '../components/ChessClock';
import { MoveHistory } from '../components/MoveHistory';
import { PromotionModal } from '../components/PromotionModal';
import { GameResultModal } from '../components/GameResultModal';

interface PlayPageProps {
  game: ReturnType<typeof useChessGame>;
  settings: UserSettings;
  onOpenSetup: () => void;
}

export const PlayPage: React.FC<PlayPageProps> = ({ game, settings, onOpenSetup }) => {
  const lang = settings.language;

  // Keyboard shortcuts: F = flip, U = undo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'f' || e.key === 'F') {
        game.setFlipped((v) => !v);
      } else if (e.key === 'u' || e.key === 'U') {
        game.undoMove();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game]);

  const topColor = game.flipped ? 'w' : 'b';
  const bottomColor = game.flipped ? 'b' : 'w';

  const getPlayerProps = (color: 'w' | 'b') => {
    const isWhite = color === 'w';
    const isAI = game.config.mode === 'ai' && game.config.playerColor !== color;
    const isActive = !game.isGameOver && game.status.turn === color;
    const capturedPieces = isWhite ? game.captured.whiteCaptured : game.captured.blackCaptured;
    const materialLead = isWhite ? game.captured.materialAdvantage : -game.captured.materialAdvantage;

    return {
      name: isWhite ? game.config.whiteName : game.config.blackName,
      color,
      isAI,
      isActive,
      isThinking: isAI && game.isAiThinking,
      timeMs: isWhite ? game.clock.whiteMs : game.clock.blackMs,
      isUnlimited: game.clock.isUnlimited,
      capturedPieces,
      materialLead,
      pieceStyle: settings.pieceStyle,
    };
  };

  let statusBanner = '';
  if (game.isGameOver) {
    statusBanner = game.status.isCheckmate
      ? t(lang, 'checkmate')
      : game.effectiveOutcome === 'draw'
      ? t(lang, 'draw')
      : game.effectiveOutcome === 'white'
      ? t(lang, 'whiteWins')
      : t(lang, 'blackWins');
  } else if (game.isAiThinking) {
    statusBanner = t(lang, 'aiThinking');
  } else if (game.config.mode === 'ai' && game.status.turn === game.config.playerColor) {
    statusBanner = t(lang, 'yourTurn');
  } else {
    statusBanner = game.status.turn === 'w' ? t(lang, 'whiteTurn') : t(lang, 'blackTurn');
  }

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-4 sm:py-6 animate-fade-in">
      {/* Screen-reader live status */}
      <div className="sr-only" aria-live="polite" role="status">
        {statusBanner} {game.status.isCheck ? t(lang, 'check') : ''}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left / Center: Board & Clocks */}
        <div className="lg:col-span-7 xl:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-[600px] space-y-2.5">
            <ChessClock {...getPlayerProps(topColor)} />

            <ChessBoard
              fen={game.fen}
              boardTheme={settings.boardTheme}
              pieceStyle={settings.pieceStyle}
              flipped={game.flipped}
              showCoordinates={settings.showCoordinates}
              highlightLegalMoves={settings.highlightLegalMoves}
              disabled={game.isGameOver || game.isAiThinking || game.clock.isPaused}
              allowedColor={game.config.mode === 'ai' ? game.config.playerColor : null}
              lastMove={game.lastMove}
              kingInCheckSquare={game.status.kingInCheckSquare}
              onMove={game.handlePlayerMoveAttempt}
            />

            <ChessClock {...getPlayerProps(bottomColor)} />
          </div>
        </div>

        {/* Right Panel: Status, Controls, Move History */}
        <div className="lg:col-span-5 xl:col-span-5 space-y-4">
          {/* Status Card */}
          <div className="card-surface p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-3 w-3 rounded-full ${
                    game.isGameOver
                      ? 'bg-slate-500'
                      : game.status.turn === 'w'
                      ? 'bg-white ring-2 ring-gold-400'
                      : 'bg-charcoal-950 ring-2 ring-gold-400'
                  }`}
                />
                <span className="font-bold text-base text-slate-100">{statusBanner}</span>
              </div>

              <span className="rounded-lg bg-charcoal-800 border border-white/10 px-2.5 py-1 text-xs font-mono text-gold-300">
                {game.config.timeControl.label}
              </span>
            </div>

            {/* Check Alert */}
            {game.status.isCheck && !game.isGameOver && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-sm font-semibold text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{t(lang, 'check')}</span>
              </div>
            )}

            {/* AI Thinking Bar with Stop button */}
            {game.isAiThinking && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-gold-500/10 border border-gold-500/30 px-3 py-2 text-xs text-gold-300">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 animate-spin" />
                  <span>{t(lang, 'aiThinking')}</span>
                </div>
                <button
                  type="button"
                  onClick={game.stopAi}
                  className="inline-flex items-center gap-1 rounded-lg bg-charcoal-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:text-white border border-white/10"
                >
                  <StopIcon className="w-3 h-3 fill-current" />
                  {t(lang, 'stopAi')}
                </button>
              </div>
            )}

            {/* Draw Offer Banner (2P mode) */}
            {game.drawOfferBy && game.config.mode === 'local' && !game.isGameOver && (
              <div className="rounded-xl bg-gold-500/15 border border-gold-500/40 p-3 space-y-2">
                <p className="text-xs font-semibold text-gold-200">
                  {game.drawOfferBy === 'w' ? game.config.whiteName : game.config.blackName}{' '}
                  {t(lang, 'drawOfferedBy')}
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={game.acceptDraw} className="btn-gold text-xs py-1.5 flex-1">
                    {t(lang, 'acceptDraw')}
                  </button>
                  <button type="button" onClick={game.declineDraw} className="btn-secondary text-xs py-1.5 flex-1">
                    {t(lang, 'declineDraw')}
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={game.undoMove}
                disabled={game.moves.length === 0 || game.isGameOver}
                className="btn-secondary text-xs py-2.5"
              >
                <Undo2 className="w-4 h-4" />
                <span>{t(lang, 'undo')}</span>
              </button>

              <button
                type="button"
                onClick={() => game.setFlipped((v) => !v)}
                className="btn-secondary text-xs py-2.5"
              >
                <FlipVertical2 className="w-4 h-4" />
                <span>{t(lang, 'flipBoard')}</span>
              </button>

              {!game.clock.isUnlimited && (
                <button
                  type="button"
                  onClick={game.clock.togglePause}
                  disabled={game.isGameOver}
                  className="btn-secondary text-xs py-2.5"
                >
                  {game.clock.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  <span>{game.clock.isPaused ? t(lang, 'resumeClock') : t(lang, 'paused')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={game.offerDraw}
                disabled={game.isGameOver}
                className="btn-secondary text-xs py-2.5"
              >
                <Handshake className="w-4 h-4" />
                <span>{t(lang, 'offerDraw')}</span>
              </button>

              <button
                type="button"
                onClick={game.resign}
                disabled={game.isGameOver}
                className="btn-secondary text-xs py-2.5 hover:border-rose-500/50 hover:text-rose-300"
              >
                <Flag className="w-4 h-4" />
                <span>{t(lang, 'resign')}</span>
              </button>

              <button type="button" onClick={game.restartGame} className="btn-secondary text-xs py-2.5">
                <RotateCcw className="w-4 h-4" />
                <span>{t(lang, 'restart')}</span>
              </button>
            </div>

            <button type="button" onClick={onOpenSetup} className="btn-gold w-full text-sm">
              <SlidersHorizontal className="w-4 h-4" />
              <span>{t(lang, 'newGame')}</span>
            </button>
          </div>

          {/* Move History & FEN/PGN */}
          <MoveHistory
            moves={game.moves}
            fen={game.fen}
            pgn={game.pgn}
            lang={lang}
            onImport={game.importPosition}
          />
        </div>
      </div>

      {/* Pawn Promotion Modal */}
      {game.pendingPromotion && (
        <PromotionModal
          color={game.pendingPromotion.color}
          pieceStyle={settings.pieceStyle}
          lang={lang}
          onSelect={game.confirmPromotion}
          onCancel={game.cancelPromotion}
        />
      )}

      {/* Game Result Modal */}
      {game.showResultModal && game.effectiveOutcome && game.effectiveReason && (
        <GameResultModal
          outcome={game.effectiveOutcome}
          reason={game.effectiveReason}
          mode={game.config.mode}
          playerColor={game.config.playerColor}
          whiteName={game.config.whiteName}
          blackName={game.config.blackName}
          movesCount={game.moves.length}
          pgn={game.pgn}
          lang={lang}
          onPlayAgain={game.restartGame}
          onNewSetup={() => {
            game.setShowResultModal(false);
            onOpenSetup();
          }}
          onClose={() => game.setShowResultModal(false)}
        />
      )}
    </div>
  );
};
