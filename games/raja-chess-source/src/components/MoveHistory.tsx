import React, { useEffect, useRef, useState } from 'react';
import { Copy, Check, Download, Upload } from 'lucide-react';
import type { Language, MoveRecord } from '../chess/types';
import { t } from '../services/i18n';

interface MoveHistoryProps {
  moves: MoveRecord[];
  fen: string;
  pgn: string;
  lang: Language;
  onImport?: (input: string) => boolean;
}

export const MoveHistory: React.FC<MoveHistoryProps> = ({
  moves,
  fen,
  pgn,
  lang,
  onImport,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copiedType, setCopiedType] = useState<'pgn' | 'fen' | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<'ok' | 'err' | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [moves.length]);

  const pairs: Array<{ moveNumber: number; white?: MoveRecord; black?: MoveRecord }> = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  const copyText = (text: string, type: 'pgn' | 'fen') => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1600);
    });
  };

  const downloadPgn = () => {
    const content = pgn || `[Event "RAJA CHESS"]\n[FEN "${fen}"]\n*`;
    const blob = new Blob([content], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `raja-chess-${new Date().toISOString().slice(0, 10)}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = () => {
    if (!onImport || !importText.trim()) return;
    const ok = onImport(importText.trim());
    setImportFeedback(ok ? 'ok' : 'err');
    if (ok) {
      setTimeout(() => {
        setShowImport(false);
        setImportText('');
        setImportFeedback(null);
      }, 900);
    }
  };

  return (
    <div className="card-surface flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <h3 className="text-sm font-semibold text-gold-300">{t(lang, 'moveHistory')}</h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => copyText(pgn || fen, 'pgn')}
            title={t(lang, 'copyPgn')}
            className="btn-ghost text-xs px-2 py-1"
          >
            {copiedType === 'pgn' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>PGN</span>
          </button>
          <button
            type="button"
            onClick={() => copyText(fen, 'fen')}
            title={t(lang, 'copyFen')}
            className="btn-ghost text-xs px-2 py-1"
          >
            {copiedType === 'fen' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>FEN</span>
          </button>
          <button
            type="button"
            onClick={downloadPgn}
            title={t(lang, 'exportPgn')}
            className="btn-ghost text-xs px-2 py-1"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          {onImport && (
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              title={t(lang, 'importFenPgn')}
              className="btn-ghost text-xs px-2 py-1"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {showImport && onImport && (
        <div className="p-3 border-b border-white/10 bg-charcoal-950/70 space-y-2">
          <textarea
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setImportFeedback(null);
            }}
            rows={2}
            placeholder="Paste FEN or PGN..."
            className="w-full rounded-lg bg-charcoal-900 border border-white/15 px-3 py-2 text-xs font-mono text-slate-200 focus:border-gold-400"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs">
              {importFeedback === 'ok' && <span className="text-emerald-400">{t(lang, 'importSuccess')}</span>}
              {importFeedback === 'err' && <span className="text-rose-400">{t(lang, 'invalidImport')}</span>}
            </span>
            <button type="button" onClick={handleImportSubmit} className="btn-gold text-xs px-3 py-1.5">
              {t(lang, 'loadPosition')}
            </button>
          </div>
        </div>
      )}

      <div ref={scrollRef} className="max-h-56 lg:max-h-72 overflow-y-auto px-3 py-2 font-mono text-xs">
        {pairs.length === 0 ? (
          <p className="text-center font-sans text-slate-400 py-6">{t(lang, 'noMovesYet')}</p>
        ) : (
          <div className="space-y-1">
            {pairs.map((pair, idx) => (
              <div
                key={pair.moveNumber}
                className={`grid grid-cols-[36px_1fr_1fr] items-center rounded-md px-2 py-1 ${
                  idx % 2 === 0 ? 'bg-white/[0.03]' : ''
                }`}
              >
                <span className="text-slate-500">{pair.moveNumber}.</span>
                <span className="font-semibold text-slate-100">{pair.white?.san ?? ''}</span>
                <span className="font-semibold text-slate-300">{pair.black?.san ?? ''}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
