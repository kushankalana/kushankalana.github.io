import React, { useState } from 'react';
import { History, Trash2, Copy, Check, Download, Cpu, Users } from 'lucide-react';
import type { Language, SavedGameRecord } from '../chess/types';
import { t } from '../services/i18n';

interface HistoryPageProps {
  history: SavedGameRecord[];
  lang: Language;
  onClearHistory: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({ history, lang, onClearHistory }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleCopy = (game: SavedGameRecord) => {
    const content = game.pgn || game.finalFen;
    navigator.clipboard?.writeText(content).then(() => {
      setCopiedId(game.id);
      setTimeout(() => setCopiedId(null), 1600);
    });
  };

  const handleDownload = (game: SavedGameRecord) => {
    const content = game.pgn || `[FEN "${game.finalFen}"]\n*`;
    const blob = new Blob([content], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `raja-chess-${game.dateIso.slice(0, 10)}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold gold-gradient-text flex items-center gap-2.5">
            <History className="w-7 h-7 text-gold-400" />
            <span>{t(lang, 'history')}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">{t(lang, 'recentGames')}</p>
        </div>

        {history.length > 0 && (
          <div>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="btn-secondary text-xs hover:border-rose-500/50 hover:text-rose-300"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t(lang, 'clearHistory')}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs">
                <span className="text-rose-200">{t(lang, 'clearHistoryConfirm')}</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-500"
                >
                  {t(lang, 'confirm')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg bg-charcoal-800 px-2.5 py-1 text-slate-300 hover:text-white"
                >
                  {t(lang, 'cancel')}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="card-surface p-10 text-center text-slate-400">{t(lang, 'noHistoryYet')}</div>
      ) : (
        <div className="space-y-3">
          {history.map((game) => {
            const resultBadge =
              game.result === 'draw'
                ? '½ - ½'
                : game.result === 'white'
                ? '1 - 0'
                : '0 - 1';

            return (
              <div
                key={game.id}
                className="card-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-gold-500/35 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 rounded-md bg-charcoal-800 border border-white/10 px-2 py-0.5 text-[11px] font-medium text-gold-300">
                      {game.mode === 'ai' ? <Cpu className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                      {game.mode === 'ai' ? 'Stockfish AI' : t(lang, 'twoPlayer')}
                    </span>
                    <span className="font-mono text-xs font-bold text-white bg-gold-500/20 border border-gold-500/30 rounded-md px-2 py-0.5">
                      {resultBadge}
                    </span>
                    <span className="font-mono text-xs text-slate-400">{game.timeControlLabel}</span>
                    <span className="text-xs text-slate-500">
                      {new Date(game.dateIso).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-slate-100">
                    {game.whiteName} <span className="text-slate-500 font-normal">vs</span> {game.blackName}
                  </div>

                  <div className="text-xs text-slate-400 flex items-center gap-3">
                    <span>
                      {t(lang, 'movesLabel')}: {Math.ceil(game.movesCount / 2)}
                    </span>
                    <span>
                      {t(lang, 'durationLabel')}: {formatDuration(game.durationSeconds)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleCopy(game)}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    {copiedId === game.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === game.id ? t(lang, 'copied') : 'PGN'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(game)}
                    className="btn-secondary text-xs py-1.5 px-3"
                    title={t(lang, 'exportPgn')}
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
