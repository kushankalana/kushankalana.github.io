import React from 'react';
import { Settings, Volume2, Palette, Globe, Eye, ShieldCheck, RotateCcw } from 'lucide-react';
import type { UserSettings } from '../chess/types';
import { BOARD_THEME_LIST, PIECE_STYLES } from '../data/themes';
import { DEFAULT_SETTINGS } from '../services/storage';
import { t } from '../services/i18n';
import { ChessPiece } from '../components/ChessPiece';

interface SettingsPageProps {
  settings: UserSettings;
  onChange: (next: UserSettings) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ settings, onChange }) => {
  const lang = settings.language;

  const update = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold gold-gradient-text flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-gold-400" />
          <span>{t(lang, 'settings')}</span>
        </h1>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_SETTINGS)}
          className="btn-secondary text-xs"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t(lang, 'resetSettings')}</span>
        </button>
      </div>

      {/* Language */}
      <section className="card-surface p-5 space-y-3">
        <h2 className="text-sm font-semibold text-gold-300 flex items-center gap-2">
          <Globe className="w-4 h-4" />
          {t(lang, 'language')}
        </h2>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            type="button"
            onClick={() => update('language', 'si')}
            className={`rounded-xl py-3 px-4 border text-sm font-semibold transition-all ${
              settings.language === 'si'
                ? 'bg-gold-500/20 border-gold-400 text-gold-300'
                : 'bg-charcoal-850 border-white/10 text-slate-300'
            }`}
          >
            සිංහල (Sinhala)
          </button>
          <button
            type="button"
            onClick={() => update('language', 'en')}
            className={`rounded-xl py-3 px-4 border text-sm font-semibold transition-all ${
              settings.language === 'en'
                ? 'bg-gold-500/20 border-gold-400 text-gold-300'
                : 'bg-charcoal-850 border-white/10 text-slate-300'
            }`}
          >
            English
          </button>
        </div>
      </section>

      {/* Board Themes (6) */}
      <section className="card-surface p-5 space-y-3">
        <h2 className="text-sm font-semibold text-gold-300 flex items-center gap-2">
          <Palette className="w-4 h-4" />
          {t(lang, 'boardTheme')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {BOARD_THEME_LIST.map((theme) => {
            const active = settings.boardTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => update('boardTheme', theme.id)}
                className={`flex items-center gap-3 rounded-xl p-3 border text-left transition-all ${
                  active
                    ? 'bg-gold-500/15 border-gold-400 shadow-gold'
                    : 'bg-charcoal-850 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="grid grid-cols-2 w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/20">
                  <span style={{ backgroundColor: theme.lightSquare }} />
                  <span style={{ backgroundColor: theme.darkSquare }} />
                  <span style={{ backgroundColor: theme.darkSquare }} />
                  <span style={{ backgroundColor: theme.lightSquare }} />
                </div>
                <span className={`text-xs sm:text-sm font-semibold ${active ? 'text-gold-300' : 'text-slate-200'}`}>
                  {lang === 'si' ? theme.nameSi : theme.nameEn}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Piece Styles (3) */}
      <section className="card-surface p-5 space-y-3">
        <h2 className="text-sm font-semibold text-gold-300">{t(lang, 'pieceStyle')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PIECE_STYLES.map((style) => {
            const active = settings.pieceStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => update('pieceStyle', style.id)}
                className={`rounded-xl p-4 border text-left transition-all ${
                  active
                    ? 'bg-gold-500/15 border-gold-400 shadow-gold'
                    : 'bg-charcoal-850 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 mb-2.5">
                  <div className="w-9 h-9">
                    <ChessPiece type="k" color="w" styleId={style.id} />
                  </div>
                  <div className="w-9 h-9">
                    <ChessPiece type="n" color="b" styleId={style.id} />
                  </div>
                  <div className="w-9 h-9">
                    <ChessPiece type="q" color="w" styleId={style.id} />
                  </div>
                </div>
                <div className={`text-sm font-semibold ${active ? 'text-gold-300' : 'text-slate-100'}`}>
                  {lang === 'si' ? style.nameSi : style.nameEn}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {lang === 'si' ? style.descriptionSi : style.descriptionEn}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Audio */}
      <section className="card-surface p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gold-300 flex items-center gap-2">
          <Volume2 className="w-4 h-4" />
          {t(lang, 'audioSettings')}
        </h2>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-slate-200">{t(lang, 'soundEffects')}</span>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => update('soundEnabled', e.target.checked)}
            className="h-5 w-5 accent-gold-500 rounded"
          />
        </label>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{t(lang, 'volume')}</span>
            <span className="font-mono">{Math.round(settings.soundVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.soundVolume}
            disabled={!settings.soundEnabled}
            onChange={(e) => update('soundVolume', Number(e.target.value))}
            className="w-full accent-gold-500"
          />
        </div>
      </section>

      {/* Display & Accessibility */}
      <section className="card-surface p-5 space-y-3.5">
        <h2 className="text-sm font-semibold text-gold-300 flex items-center gap-2">
          <Eye className="w-4 h-4" />
          {t(lang, 'displayAccessibility')}
        </h2>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-slate-200">{t(lang, 'showCoordinates')}</span>
          <input
            type="checkbox"
            checked={settings.showCoordinates}
            onChange={(e) => update('showCoordinates', e.target.checked)}
            className="h-5 w-5 accent-gold-500 rounded"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-slate-200">{t(lang, 'highlightLegalMoves')}</span>
          <input
            type="checkbox"
            checked={settings.highlightLegalMoves}
            onChange={(e) => update('highlightLegalMoves', e.target.checked)}
            className="h-5 w-5 accent-gold-500 rounded"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-slate-200">{t(lang, 'reducedMotion')}</span>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => update('reducedMotion', e.target.checked)}
            className="h-5 w-5 accent-gold-500 rounded"
          />
        </label>
      </section>

      {/* Privacy Note */}
      <section className="card-surface p-4 flex items-start gap-3 text-xs text-slate-300">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-slate-100 mb-0.5">{t(lang, 'dataPrivacy')}</div>
          <p className="text-slate-400">{t(lang, 'localDataNote')}</p>
        </div>
      </section>
    </div>
  );
};
