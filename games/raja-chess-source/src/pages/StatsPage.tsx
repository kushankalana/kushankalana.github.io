import React from 'react';
import { BarChart3, Trophy, Flame, Award, Cpu, Users } from 'lucide-react';
import type { Language, UserStats } from '../chess/types';
import { t } from '../services/i18n';

interface StatsPageProps {
  stats: UserStats;
  solvedPuzzlesCount: number;
  completedLessonsCount: number;
  lang: Language;
}

export const StatsPage: React.FC<StatsPageProps> = ({
  stats,
  solvedPuzzlesCount,
  completedLessonsCount,
  lang,
}) => {
  const total = Math.max(1, stats.totalGames);
  const winPct = Math.round((stats.wins / total) * 100);
  const drawPct = Math.round((stats.draws / total) * 100);
  const lossPct = Math.max(0, 100 - winPct - drawPct);

  const cards = [
    { label: t(lang, 'totalGames'), value: stats.totalGames, color: 'text-white' },
    { label: t(lang, 'wins'), value: stats.wins, color: 'text-emerald-400' },
    { label: t(lang, 'losses'), value: stats.losses, color: 'text-rose-400' },
    { label: t(lang, 'draws'), value: stats.draws, color: 'text-amber-300' },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold gold-gradient-text flex items-center gap-2.5">
          <BarChart3 className="w-7 h-7 text-gold-400" />
          <span>{t(lang, 'stats')}</span>
        </h1>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card-surface p-5">
            <div className="text-xs text-slate-400 mb-1">{c.label}</div>
            <div className={`text-3xl font-extrabold font-mono ${c.color}`}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Win Rate & Streaks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-surface p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-gold-500/15 border border-gold-500/35 flex items-center justify-center text-gold-400">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400">{t(lang, 'winRate')}</div>
            <div className="text-2xl font-bold text-gold-300 font-mono">{stats.winPercentage}%</div>
          </div>
        </div>

        <div className="card-surface p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-orange-500/15 border border-orange-500/35 flex items-center justify-center text-orange-400">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400">{t(lang, 'currentStreak')}</div>
            <div className="text-2xl font-bold text-white font-mono">{stats.currentStreak}</div>
          </div>
        </div>

        <div className="card-surface p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400">{t(lang, 'bestStreak')}</div>
            <div className="text-2xl font-bold text-emerald-300 font-mono">{stats.bestStreak}</div>
          </div>
        </div>
      </div>

      {/* Distribution Bar */}
      <div className="card-surface p-5 space-y-3">
        <h2 className="text-sm font-semibold text-gold-300">{t(lang, 'winRate')}</h2>
        {stats.totalGames === 0 ? (
          <p className="text-xs text-slate-400">{t(lang, 'noHistoryYet')}</p>
        ) : (
          <>
            <div className="h-4 w-full rounded-full overflow-hidden flex bg-charcoal-800">
              {winPct > 0 && <div style={{ width: `${winPct}%` }} className="bg-emerald-500" />}
              {drawPct > 0 && <div style={{ width: `${drawPct}%` }} className="bg-amber-400" />}
              {lossPct > 0 && <div style={{ width: `${lossPct}%` }} className="bg-rose-500" />}
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                {t(lang, 'wins')}: {winPct}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                {t(lang, 'draws')}: {drawPct}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                {t(lang, 'losses')}: {lossPct}%
              </span>
            </div>
          </>
        )}
      </div>

      {/* Mode & Learning Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-300">
              <Cpu className="w-4 h-4 text-gold-400" />
              {t(lang, 'playAI')}
            </span>
            <span className="font-mono font-bold text-white">{stats.aiGames}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-300">
              <Users className="w-4 h-4 text-gold-400" />
              {t(lang, 'twoPlayer')}
            </span>
            <span className="font-mono font-bold text-white">{stats.localGames}</span>
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-300">{t(lang, 'academy')}</span>
            <span className="font-mono font-bold text-gold-300">{completedLessonsCount} / 15</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-300">{t(lang, 'puzzles')}</span>
            <span className="font-mono font-bold text-gold-300">{solvedPuzzlesCount} / 12</span>
          </div>
        </div>
      </div>
    </div>
  );
};
