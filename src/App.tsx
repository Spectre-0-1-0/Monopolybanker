import { useState, useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import { HomeScreen } from './screens/HomeScreen';
import { NewGameScreen } from './screens/NewGameScreen';
import { MainScreen } from './screens/MainScreen';
import { EffectOverlay } from './components/EffectOverlay';
import { Toast } from './components/ui/Toast';
import { MIN_PLAYERS } from './data/boardData';
import { wakeLock } from './utils/wakeLock';

type Screen = 'home' | 'newGame' | 'main';

export function App() {
  const { status, players, activePlayerId, setActivePlayer } = useGameStore();
  const [currentScreen, setCurrentScreen] = useState<Screen>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('screen');
      if (param === 'main' || param === 'newGame') return param;
    }
    return 'home';
  });

  const hasActiveGame = status === 'playing' && players.length >= MIN_PLAYERS;

  // Migrate older persisted states seamlessly if activePlayerId is missing
  useEffect(() => {
    if (players.length > 0 && (!activePlayerId || !players.some((p) => p.id === activePlayerId))) {
      const firstActive = players.find((p) => !p.bankrupt) || players[0];
      if (firstActive) {
        setActivePlayer(firstActive.id);
      }
    }
  }, [players, activePlayerId, setActivePlayer]);

  // Manage Screen Wake Lock during active game
  useEffect(() => {
    if (status === 'playing') {
      wakeLock.requestLock();

      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible' && status === 'playing') {
          wakeLock.requestLock();
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        wakeLock.releaseLock();
      };
    } else {
      wakeLock.releaseLock();
    }
  }, [status]);

  // If user is on 'main' screen but game was reset, revert to 'home'
  useEffect(() => {
    if (currentScreen === 'main' && !hasActiveGame && status !== 'finished') {
      setCurrentScreen('home');
    }
  }, [currentScreen, hasActiveGame, status]);

  return (
    <main className="min-h-screen bg-page text-ink flex flex-col w-full overflow-x-hidden">
      {currentScreen === 'home' && (
        <HomeScreen
          onStartNewGame={() => setCurrentScreen('newGame')}
          onContinueGame={() => setCurrentScreen('main')}
        />
      )}

      {currentScreen === 'newGame' && (
        <NewGameScreen
          onBack={() => setCurrentScreen('home')}
          onGameStarted={() => setCurrentScreen('main')}
        />
      )}

      {currentScreen === 'main' && (
        <MainScreen onNavigateHome={() => setCurrentScreen('home')} />
      )}

      {/* Persistent Bottom Toast with Undo */}
      <Toast />

      {/* Global Effect Screen Overlay */}
      <EffectOverlay />
    </main>
  );
}

export default App;
