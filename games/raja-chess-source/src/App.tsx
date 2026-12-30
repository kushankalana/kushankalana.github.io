import React, { useEffect, useMemo, useState } from 'react';
import type { GameConfig, GameMode, RoutePage, SavedGameRecord, UserSettings } from './chess/types';
import {
  clearGameHistory,
  computeStats,
  loadActiveGame,
  loadCompletedLessons,
  loadGameHistory,
  loadSettings,
  loadSolvedPuzzles,
  markLessonCompleted,
  markPuzzleSolved,
  saveSettings,
} from './services/storage';
import { useChessGame } from './hooks/useChessGame';
import { Navbar } from './components/Navbar';
import { GameSetupModal } from './components/GameSetupModal';
import { HomePage } from './pages/HomePage';
import { PlayPage } from './pages/PlayPage';
import { AcademyPage } from './pages/AcademyPage';
import { PuzzlesPage } from './pages/PuzzlesPage';
import { HistoryPage } from './pages/HistoryPage';
import { StatsPage } from './pages/StatsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';

const VALID_PAGES: RoutePage[] = [
  'home',
  'play',
  'academy',
  'puzzles',
  'history',
  'stats',
  'settings',
  'about',
];

function getRouteFromHash(): RoutePage {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase() as RoutePage;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

export const App: React.FC = () => {
  const [page, setPage] = useState<RoutePage>(getRouteFromHash);
  const [settings, setSettings] = useState<UserSettings>(loadSettings);
  const [history, setHistory] = useState<SavedGameRecord[]>(loadGameHistory);
  const [completedLessons, setCompletedLessons] = useState<string[]>(loadCompletedLessons);
  const [solvedPuzzles, setSolvedPuzzles] = useState<string[]>(loadSolvedPuzzles);

  const [setupModalMode, setSetupModalMode] = useState<GameMode | null>(null);

  const initialSnapshot = useMemo(() => loadActiveGame(), []);

  const game = useChessGame(settings, initialSnapshot, (updatedHistory) => {
    setHistory(updatedHistory);
  });

  const stats = useMemo(() => computeStats(history), [history]);
  const hasActiveGame = !game.isGameOver && game.moves.length > 0;

  // Sync hash navigation so GitHub Pages refreshes & direct links always work
  useEffect(() => {
    const onHashChange = () => setPage(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Apply reduced motion and HTML lang attribute
  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.documentElement.classList.toggle('reduce-motion', settings.reducedMotion);
    saveSettings(settings);
  }, [settings]);

  const navigate = (nextPage: RoutePage) => {
    setPage(nextPage);
    window.location.hash = `#/${nextPage}`;
    window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
  };

  const handleStartConfiguredGame = (config: GameConfig) => {
    setSetupModalMode(null);
    game.startNewGame(config);
    navigate('play');
  };

  return (
    <div className="min-h-screen flex flex-col bg-charcoal-950 text-slate-100">
      <Navbar
        currentPage={page}
        lang={settings.language}
        soundEnabled={settings.soundEnabled}
        onNavigate={navigate}
        onToggleLanguage={() =>
          setSettings((s) => ({ ...s, language: s.language === 'si' ? 'en' : 'si' }))
        }
        onToggleSound={() => setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}
      />

      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            settings={settings}
            hasActiveGame={hasActiveGame}
            stats={stats}
            solvedPuzzlesCount={solvedPuzzles.length}
            completedLessonsCount={completedLessons.length}
            onStartNewGame={(mode) => setSetupModalMode(mode)}
            onContinueGame={() => navigate('play')}
            onNavigate={navigate}
          />
        )}

        {page === 'play' && (
          <PlayPage
            game={game}
            settings={settings}
            onOpenSetup={() => setSetupModalMode(game.config.mode)}
          />
        )}

        {page === 'academy' && (
          <AcademyPage
            settings={settings}
            completedLessons={completedLessons}
            onCompleteLesson={(id) => setCompletedLessons(markLessonCompleted(id))}
          />
        )}

        {page === 'puzzles' && (
          <PuzzlesPage
            settings={settings}
            solvedPuzzles={solvedPuzzles}
            onSolvePuzzle={(id) => setSolvedPuzzles(markPuzzleSolved(id))}
          />
        )}

        {page === 'history' && (
          <HistoryPage
            history={history}
            lang={settings.language}
            onClearHistory={() => {
              clearGameHistory();
              setHistory([]);
            }}
          />
        )}

        {page === 'stats' && (
          <StatsPage
            stats={stats}
            solvedPuzzlesCount={solvedPuzzles.length}
            completedLessonsCount={completedLessons.length}
            lang={settings.language}
          />
        )}

        {page === 'settings' && <SettingsPage settings={settings} onChange={setSettings} />}

        {page === 'about' && <AboutPage lang={settings.language} />}
      </main>

      <footer className="border-t border-white/10 bg-charcoal-950/90 py-5 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-display text-gold-400/90 font-semibold tracking-wide">
            RAJA CHESS — රජ චෙස්
          </span>
          <span>සිංහලෙන් චෙස් ක්‍රීඩා කරමු. • Powered by chess.js & Stockfish</span>
        </div>
      </footer>

      {setupModalMode !== null && (
        <GameSetupModal
          initialMode={setupModalMode}
          lang={settings.language}
          onStart={handleStartConfiguredGame}
          onClose={() => setSetupModalMode(null)}
        />
      )}
    </div>
  );
};

export default App;
