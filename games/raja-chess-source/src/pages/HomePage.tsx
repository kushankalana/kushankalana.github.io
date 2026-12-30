import React from 'react';
import {
  Crown,
  Cpu,
  Users,
  GraduationCap,
  Puzzle,
  History,
  BarChart3,
  Settings,
  Info,
  Play,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import type { GameMode, RoutePage, UserSettings, UserStats } from '../chess/types';
import { t } from '../services/i18n';
import { ChessBoard } from '../components/ChessBoard';

interface HomePageProps {
  settings: UserSettings;
  hasActiveGame: boolean;
  stats: UserStats;
  solvedPuzzlesCount: number;
  completedLessonsCount: number;
  onStartNewGame: (mode: GameMode) => void;
  onContinueGame: () => void;
  onNavigate: (page: RoutePage) => void;
}

const SHOWCASE_FEN = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5';

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  hasActiveGame,
  stats,
  solvedPuzzlesCount,
  completedLessonsCount,
  onStartNewGame,
  onContinueGame,
  onNavigate,
}) => {
  const lang = settings.language;

  const featureCards: Array<{
    title: string;
    desc: string;
    icon: React.ReactNode;
    action: () => void;
    accent?: boolean;
    badge?: string;
  }> = [
    {
      title: t(lang, 'playAI'),
      desc:
        lang === 'si'
          ? 'ආරම්භක සිට විශේෂඥ දක්වා Stockfish AI සමඟ තරඟ කරන්න.'
          : 'Challenge Stockfish AI across 5 calibrated skill levels.',
      icon: <Cpu className="w-5 h-5" />,
      action: () => onStartNewGame('ai'),
      accent: true,
    },
    {
      title: t(lang, 'twoPlayer'),
      desc:
        lang === 'si'
          ? 'එකම උපාංගයේ මිතුරෙකු සමඟ චෙස් ක්‍රීඩා කරන්න.'
          : 'Play pass-and-play chess with a friend on the same device.',
      icon: <Users className="w-5 h-5" />,
      action: () => onStartNewGame('local'),
    },
    {
      title: t(lang, 'academy'),
      desc:
        lang === 'si'
          ? 'ආරම්භක සහ උපක්‍රමික පාඩම් 15ක් සිංහලෙන් ප්‍රායෝගිකව ඉගෙන ගන්න.'
          : '15 interactive beginner and tactical lessons in Sinhala & English.',
      icon: <GraduationCap className="w-5 h-5" />,
      action: () => onNavigate('academy'),
      badge: `${completedLessonsCount}/15`,
    },
    {
      title: t(lang, 'puzzles'),
      desc:
        lang === 'si'
          ? 'චෙක්මේට්, ෆෝක් සහ පින් ප්‍රහේලිකා විසඳා දක්ෂතාවය වැඩි කරගන්න.'
          : 'Sharpen your calculation with verified mate & tactical puzzles.',
      icon: <Puzzle className="w-5 h-5" />,
      action: () => onNavigate('puzzles'),
      badge: `${solvedPuzzlesCount}/12`,
    },
    {
      title: t(lang, 'history'),
      desc:
        lang === 'si'
          ? 'ඔබ ක්‍රීඩා කළ සියලුම තරඟ සහ PGN වාර්තා පරීක්ෂා කරන්න.'
          : 'Review past matches and export PGN notation anytime.',
      icon: <History className="w-5 h-5" />,
      action: () => onNavigate('history'),
    },
    {
      title: t(lang, 'stats'),
      desc:
        lang === 'si'
          ? 'ජයග්‍රහණ ප්‍රතිශතය, ජය පෙළ සහ ප්‍රගතිය බලන්න.'
          : 'Track win rate, streaks, and AI vs local match totals.',
      icon: <BarChart3 className="w-5 h-5" />,
      action: () => onNavigate('stats'),
      badge: stats.totalGames > 0 ? `${stats.winPercentage}%` : undefined,
    },
    {
      title: t(lang, 'settings'),
      desc:
        lang === 'si'
          ? 'පුවරු තේමා 6ක්, ඉත්තන්ගේ විලාස 3ක්, ශබ්ද සහ භාෂාව සකසන්න.'
          : 'Customize 6 board themes, 3 piece styles, audio & language.',
      icon: <Settings className="w-5 h-5" />,
      action: () => onNavigate('settings'),
    },
    {
      title: t(lang, 'about'),
      desc:
        lang === 'si'
          ? 'රජ චෙස් වේදිකාව සහ යතුරුපුවරු කෙටිමං ගැන දැනගන්න.'
          : 'Learn about RAJA CHESS, architecture, and shortcuts.',
      icon: <Info className="w-5 h-5" />,
      action: () => onNavigate('about'),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12 space-y-12 animate-fade-in">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-gold-500/25 bg-gradient-to-br from-charcoal-900 via-charcoal-900 to-charcoal-950 p-6 sm:p-10 shadow-board">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gold-500/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-gold-500/10 px-3.5 py-1.5 text-xs font-medium text-gold-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t(lang, 'heroBadge')}</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Crown className="w-8 h-8 sm:w-10 sm:h-10 text-gold-400 shrink-0" />
                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-wide gold-gradient-text">
                  RAJA CHESS
                </h1>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-slate-100">
                {t(lang, 'brandSinhala')} — <span className="text-gold-300">{t(lang, 'tagline')}</span>
              </p>
            </div>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {t(lang, 'heroDescription')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onStartNewGame('ai')}
                className="btn-gold text-sm sm:text-base px-6 py-3"
              >
                <Play className="w-4 h-4 fill-current" />
                {t(lang, 'newGame')}
              </button>

              {hasActiveGame && (
                <button
                  type="button"
                  onClick={onContinueGame}
                  className="btn-secondary border-gold-500/40 text-gold-300 text-sm sm:text-base px-5 py-3"
                >
                  <RotateCw className="w-4 h-4" />
                  {t(lang, 'continueGame')}
                </button>
              )}

              <button
                type="button"
                onClick={() => onStartNewGame('local')}
                className="btn-secondary text-sm sm:text-base px-5 py-3"
              >
                <Users className="w-4 h-4" />
                {t(lang, 'twoPlayer')}
              </button>
            </div>

            {/* Quick Stats Ribbon */}
            <div className="grid grid-cols-3 gap-3 pt-3 max-w-md">
              <div className="rounded-xl bg-charcoal-950/75 border border-white/10 p-3">
                <div className="text-lg font-bold text-gold-300">{stats.totalGames}</div>
                <div className="text-[11px] text-slate-400">{t(lang, 'totalGames')}</div>
              </div>
              <div className="rounded-xl bg-charcoal-950/75 border border-white/10 p-3">
                <div className="text-lg font-bold text-emerald-400">{stats.wins}</div>
                <div className="text-[11px] text-slate-400">{t(lang, 'wins')}</div>
              </div>
              <div className="rounded-xl bg-charcoal-950/75 border border-white/10 p-3">
                <div className="text-lg font-bold text-gold-300">{solvedPuzzlesCount}/12</div>
                <div className="text-[11px] text-slate-400">{t(lang, 'puzzles')}</div>
              </div>
            </div>
          </div>

          {/* Showcase Board */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[340px] sm:max-w-[380px] relative">
              <div
                className="pointer-events-none absolute -inset-3 rounded-2xl bg-gradient-to-tr from-gold-500/20 via-transparent to-gold-400/20 blur-xl"
                aria-hidden="true"
              />
              <div className="relative">
                <ChessBoard
                  fen={SHOWCASE_FEN}
                  boardTheme={settings.boardTheme}
                  pieceStyle={settings.pieceStyle}
                  showCoordinates={settings.showCoordinates}
                  disabled
                  lastMove={{ from: 'f1', to: 'c4' }}
                  onMove={() => {}}
                  ariaLabel="RAJA CHESS showcase position"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Menu Grid */}
      <section aria-label="Platform menu">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featureCards.map((card) => (
            <button
              key={card.title}
              type="button"
              onClick={card.action}
              className={`group text-left rounded-2xl p-5 border transition-all duration-200 hover:-translate-y-0.5 ${
                card.accent
                  ? 'bg-gradient-to-br from-gold-500/15 to-charcoal-900 border-gold-500/40 hover:border-gold-400 shadow-gold'
                  : 'bg-charcoal-900/85 border-white/10 hover:border-gold-500/40 hover:bg-charcoal-850'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                    card.accent
                      ? 'bg-gold-500 text-charcoal-950'
                      : 'bg-charcoal-800 text-gold-300 group-hover:bg-gold-500/20'
                  }`}
                >
                  {card.icon}
                </div>
                {card.badge && (
                  <span className="rounded-full bg-gold-500/15 border border-gold-500/30 px-2.5 py-0.5 text-xs font-semibold text-gold-300">
                    {card.badge}
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-base text-slate-100 group-hover:text-gold-300 transition-colors mb-1">
                {card.title}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
