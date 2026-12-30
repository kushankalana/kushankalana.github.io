import React, { useState } from 'react';
import {
  Crown,
  Swords,
  GraduationCap,
  Puzzle,
  History,
  BarChart3,
  Settings,
  Info,
  Volume2,
  VolumeX,
  Menu,
  X,
  Home,
} from 'lucide-react';
import type { Language, RoutePage } from '../chess/types';
import { t } from '../services/i18n';

interface NavbarProps {
  currentPage: RoutePage;
  lang: Language;
  soundEnabled: boolean;
  onNavigate: (page: RoutePage) => void;
  onToggleLanguage: () => void;
  onToggleSound: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  lang,
  soundEnabled,
  onNavigate,
  onToggleLanguage,
  onToggleSound,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: RoutePage; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t(lang, 'home'), icon: <Home className="w-4 h-4" /> },
    { id: 'play', label: t(lang, 'newGame'), icon: <Swords className="w-4 h-4" /> },
    { id: 'academy', label: t(lang, 'academy'), icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'puzzles', label: t(lang, 'puzzles'), icon: <Puzzle className="w-4 h-4" /> },
    { id: 'history', label: t(lang, 'history'), icon: <History className="w-4 h-4" /> },
    { id: 'stats', label: t(lang, 'stats'), icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: t(lang, 'settings'), icon: <Settings className="w-4 h-4" /> },
    { id: 'about', label: t(lang, 'about'), icon: <Info className="w-4 h-4" /> },
  ];

  const handleNav = (page: RoutePage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-charcoal-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 group text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-700 text-charcoal-950 shadow-gold transition-transform group-hover:scale-105">
            <Crown className="w-5 h-5 stroke-[2.4]" />
          </div>
          <div>
            <div className="font-display text-base sm:text-lg font-bold tracking-wider gold-gradient-text leading-tight">
              RAJA CHESS
            </div>
            <div className="text-[11px] text-slate-400 leading-tight">{t(lang, 'brandSinhala')}</div>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  active
                    ? 'bg-gold-500/15 text-gold-300 border border-gold-500/40'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="rounded-lg border border-gold-500/35 bg-charcoal-850 px-2.5 py-1.5 text-xs font-semibold text-gold-300 hover:bg-charcoal-800 transition-colors"
            title={t(lang, 'language')}
          >
            {lang === 'si' ? 'EN' : 'සිංහල'}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={t(lang, 'soundEffects')}
            className="rounded-lg border border-white/10 bg-charcoal-850 p-2 text-slate-300 hover:text-gold-300 hover:border-gold-500/40 transition-colors"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden rounded-lg border border-white/10 bg-charcoal-850 p-2 text-slate-200 hover:border-gold-500/40"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          className="lg:hidden border-t border-white/10 bg-charcoal-900 px-4 py-3 grid grid-cols-2 gap-2 animate-fade-in"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-left transition-all ${
                  active
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40'
                    : 'bg-charcoal-850 text-slate-200 border border-white/5 hover:border-gold-500/30'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
};
