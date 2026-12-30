import React from 'react';
import { Crown, Keyboard, Cpu, Shield, Sparkles } from 'lucide-react';
import type { Language } from '../chess/types';
import { t } from '../services/i18n';

interface AboutPageProps {
  lang: Language;
}

export const AboutPage: React.FC<AboutPageProps> = ({ lang }) => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6 animate-fade-in">
      <div className="card-surface p-6 sm:p-8 border-gold-500/30 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-700 flex items-center justify-center text-charcoal-950 shadow-gold">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold gold-gradient-text">
              {t(lang, 'aboutTitle')}
            </h1>
            <p className="text-sm text-gold-300">{t(lang, 'tagline')}</p>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{t(lang, 'aboutIntro')}</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="rounded-xl bg-charcoal-850 border border-white/10 p-4 space-y-1.5">
            <Cpu className="w-5 h-5 text-gold-400" />
            <h2 className="text-sm font-semibold text-white">Stockfish Engine</h2>
            <p className="text-xs text-slate-400">
              {lang === 'si'
                ? 'Web Worker තාක්ෂණයෙන් ක්‍රියාත්මක වන Stockfish AI එන්ජිම.'
                : 'Runs Stockfish in a background Web Worker without freezing the UI.'}
            </p>
          </div>
          <div className="rounded-xl bg-charcoal-850 border border-white/10 p-4 space-y-1.5">
            <Sparkles className="w-5 h-5 text-gold-400" />
            <h2 className="text-sm font-semibold text-white">FIDE Chess Rules</h2>
            <p className="text-xs text-slate-400">
              {lang === 'si'
                ? 'කාස්ලිං, එන් පැසාන්ට්, උසස් කිරීම් සහ සියලුම සම තත්ත්ව රීති ඇතුළත්ය.'
                : 'Complete legal move validation powered by chess.js including castling, en passant, and draw rules.'}
            </p>
          </div>
          <div className="rounded-xl bg-charcoal-850 border border-white/10 p-4 space-y-1.5">
            <Shield className="w-5 h-5 text-gold-400" />
            <h2 className="text-sm font-semibold text-white">100% Private & Local</h2>
            <p className="text-xs text-slate-400">
              {lang === 'si'
                ? 'ගිණුමක් අවශ්‍ය නොවේ. ඔබේ දත්ත ඔබේ බ්‍රව්සරයේ පමණක් සුරැකේ.'
                : 'No account required. Game history, progress, and settings stay in your browser.'}
            </p>
          </div>
        </div>
      </div>

      {/* Keyboard Shortcuts */}
      <div className="card-surface p-6 space-y-3">
        <h2 className="text-base font-bold text-gold-300 flex items-center gap-2">
          <Keyboard className="w-5 h-5" />
          {t(lang, 'keyboardShortcuts')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-charcoal-850 px-4 py-2.5 border border-white/10">
            <span className="text-slate-300">{t(lang, 'flipBoard')}</span>
            <kbd className="rounded bg-charcoal-950 border border-white/20 px-2 py-0.5 font-mono text-xs text-gold-300">
              F
            </kbd>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-charcoal-850 px-4 py-2.5 border border-white/10">
            <span className="text-slate-300">{t(lang, 'undo')}</span>
            <kbd className="rounded bg-charcoal-950 border border-white/20 px-2 py-0.5 font-mono text-xs text-gold-300">
              U
            </kbd>
          </div>
        </div>
      </div>
    </div>
  );
};
