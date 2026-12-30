import React, { useMemo, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { BoardThemeId, PieceStyleId } from '../chess/types';
import { BOARD_THEMES } from '../data/themes';
import { ChessPiece } from './ChessPiece';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

interface ChessBoardProps {
  fen: string;
  boardTheme: BoardThemeId;
  pieceStyle: PieceStyleId;
  flipped?: boolean;
  showCoordinates?: boolean;
  highlightLegalMoves?: boolean;
  disabled?: boolean;
  allowedColor?: Color | null;
  lastMove?: { from: Square; to: Square } | null;
  kingInCheckSquare?: Square | null;
  hintSquares?: { from: Square; to: Square } | null;
  onMove: (from: Square, to: Square) => void;
  ariaLabel?: string;
}

const PIECE_NAMES_EN: Record<PieceSymbol, string> = {
  k: 'King',
  q: 'Queen',
  r: 'Rook',
  b: 'Bishop',
  n: 'Knight',
  p: 'Pawn',
};

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  boardTheme,
  pieceStyle,
  flipped = false,
  showCoordinates = true,
  highlightLegalMoves = true,
  disabled = false,
  allowedColor = null,
  lastMove = null,
  kingInCheckSquare = null,
  hintSquares = null,
  onMove,
  ariaLabel = 'RAJA CHESS Board',
}) => {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [dragFrom, setDragFrom] = useState<Square | null>(null);

  const theme = BOARD_THEMES[boardTheme] ?? BOARD_THEMES.midnight;

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  // Clear selection if FEN changes and selected piece no longer belongs to side to move
  const legalMovesForSelected = useMemo<Move[]>(() => {
    if (!selectedSquare || disabled) return [];
    const piece = chess.get(selectedSquare);
    if (!piece || piece.color !== chess.turn()) return [];
    if (allowedColor && piece.color !== allowedColor) return [];
    return chess.moves({ square: selectedSquare, verbose: true });
  }, [chess, selectedSquare, disabled, allowedColor]);

  const legalTargets = useMemo(() => {
    const map = new Map<Square, { isCapture: boolean }>();
    for (const m of legalMovesForSelected) {
      map.set(m.to, { isCapture: Boolean(m.captured || m.flags.includes('e')) });
    }
    return map;
  }, [legalMovesForSelected]);

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  const canSelectSquare = (sq: Square): boolean => {
    if (disabled) return false;
    const piece = chess.get(sq);
    if (!piece) return false;
    if (piece.color !== chess.turn()) return false;
    if (allowedColor && piece.color !== allowedColor) return false;
    return true;
  };

  const handleSquareClick = (sq: Square) => {
    if (disabled) return;

    if (selectedSquare && legalTargets.has(sq)) {
      const from = selectedSquare;
      setSelectedSquare(null);
      onMove(from, sq);
      return;
    }

    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    if (canSelectSquare(sq)) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const handleDragStart = (sq: Square, e: React.DragEvent<HTMLButtonElement>) => {
    if (!canSelectSquare(sq)) {
      e.preventDefault();
      return;
    }
    setSelectedSquare(sq);
    setDragFrom(sq);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', sq);
  };

  const handleDrop = (targetSq: Square, e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const fromSq = (dragFrom || (e.dataTransfer.getData('text/plain') as Square)) || null;
    setDragFrom(null);
    if (!fromSq || disabled || fromSq === targetSq) return;

    const moves = chess.moves({ square: fromSq, verbose: true });
    if (moves.some((m) => m.to === targetSq)) {
      setSelectedSquare(null);
      onMove(fromSq, targetSq);
    }
  };

  return (
    <div
      className="relative w-full aspect-square rounded-xl overflow-hidden shadow-board select-none"
      style={{ border: `3px solid ${theme.border}` }}
      role="grid"
      aria-label={ariaLabel}
    >
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, cIdx) => {
            const sq = `${file}${rank}` as Square;
            const piece = chess.get(sq);
            const isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 0;
            const isSelected = selectedSquare === sq;
            const isLastMove = lastMove?.from === sq || lastMove?.to === sq;
            const isKingInCheck = kingInCheckSquare === sq;
            const isHintSquare = hintSquares?.from === sq || hintSquares?.to === sq;
            const targetInfo = highlightLegalMoves ? legalTargets.get(sq) : undefined;

            const baseBg = isLight ? theme.lightSquare : theme.darkSquare;
            let overlayBg: string | undefined;
            if (isSelected) {
              overlayBg = theme.selectedSquare;
            } else if (isHintSquare) {
              overlayBg = 'rgba(16, 185, 129, 0.5)';
            } else if (isLastMove) {
              overlayBg = isLight ? theme.lastMoveLight : theme.lastMoveDark;
            }

            const coordColor = isLight ? theme.coordLight : theme.coordDark;
            const pieceLabel = piece
              ? `${piece.color === 'w' ? 'White' : 'Black'} ${PIECE_NAMES_EN[piece.type]}`
              : 'Empty';

            return (
              <button
                key={sq}
                type="button"
                role="gridcell"
                aria-label={`${sq}, ${pieceLabel}${targetInfo ? ', legal move' : ''}${
                  isKingInCheck ? ', in check' : ''
                }`}
                aria-selected={isSelected}
                draggable={canSelectSquare(sq)}
                onClick={() => handleSquareClick(sq)}
                onDragStart={(e) => handleDragStart(sq, e)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(sq, e)}
                onDragEnd={() => setDragFrom(null)}
                style={{ backgroundColor: baseBg }}
                className={`relative flex items-center justify-center w-full h-full p-0.5 transition-transform duration-150 focus:z-20 ${
                  canSelectSquare(sq) || targetInfo ? 'cursor-pointer' : 'cursor-default'
                } ${isKingInCheck ? 'animate-check-pulse z-10' : ''}`}
              >
                {/* State overlay */}
                {overlayBg && (
                  <span
                    className="absolute inset-0 pointer-events-none"
                    style={{ backgroundColor: overlayBg }}
                  />
                )}

                {/* Check glow */}
                {isKingInCheck && (
                  <span
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(220,38,38,0.45) 60%, rgba(185,28,28,0) 100%)',
                    }}
                  />
                )}

                {/* Rank coordinate on left column */}
                {showCoordinates && cIdx === 0 && (
                  <span
                    className="absolute top-0.5 left-1 text-[10px] sm:text-xs font-bold leading-none pointer-events-none opacity-85"
                    style={{ color: coordColor }}
                  >
                    {rank}
                  </span>
                )}

                {/* File coordinate on bottom row */}
                {showCoordinates && rIdx === 7 && (
                  <span
                    className="absolute bottom-0.5 right-1 text-[10px] sm:text-xs font-bold leading-none pointer-events-none opacity-85"
                    style={{ color: coordColor }}
                  >
                    {file}
                  </span>
                )}

                {/* Legal move indicator (shape + ring so not color-only) */}
                {targetInfo && !targetInfo.isCapture && (
                  <span
                    className="w-[28%] h-[28%] rounded-full bg-charcoal-950/45 ring-2 ring-gold-300/75 pointer-events-none z-10 transition-transform"
                    aria-hidden="true"
                  />
                )}

                {targetInfo && targetInfo.isCapture && (
                  <span
                    className="absolute inset-[5%] rounded-full border-[4px] border-rose-500/85 ring-2 ring-gold-300/60 pointer-events-none z-10"
                    aria-hidden="true"
                  />
                )}

                {/* Chess Piece */}
                {piece && (
                  <div
                    className={`relative z-10 w-[86%] h-[86%] transition-transform duration-150 ${
                      isSelected ? 'scale-110 -translate-y-0.5' : ''
                    }`}
                  >
                    <ChessPiece type={piece.type} color={piece.color} styleId={pieceStyle} />
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
