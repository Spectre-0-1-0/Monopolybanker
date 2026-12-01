import React, { useState } from 'react';
import { CreditCard } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { SettingsModal } from '../components/SettingsModal';
import { MIN_PLAYERS, MAX_PLAYERS, formatMoney } from '../data/boardData';
import { DeviceShell } from '../components/ui/DeviceShell';
import { LcdPanel } from '../components/ui/LcdPanel';
import { Key } from '../components/ui/Key';

interface HomeScreenProps {
  onStartNewGame: () => void;
  onContinueGame: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStartNewGame,
  onContinueGame,
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { status, players } = useGameStore();

  const hasActiveGame =
    status === 'playing' &&
    players.length >= MIN_PLAYERS &&
    players.length <= MAX_PLAYERS;

  const leaderBalance =
    hasActiveGame && players.length > 0
      ? Math.max(...players.map((p) => p.balance))
      : 0;

  return (
    <DeviceShell
      contextLabel="OFFLINE READY"
      onOpenSettings={() => setIsSettingsOpen(true)}
    >
      <div className="flex flex-col flex-1 justify-between gap-4">
        {/* Top LCD Unit Display */}
        <LcdPanel
          topLine="MONOPOLY · INDIA EDITION"
          mainValue="ULTIMATE BANK"
          statusLine={
            hasActiveGame
              ? `SAVED GAME · ${players.length} PLAYERS`
              : 'TAP NEW GAME TO START'
          }
        />

        {/* Physical Card Reader Graphic */}
        <div className="my-auto flex flex-col items-center text-center py-4">
          <div className="w-full rounded-[18px] bg-housing-raised border border-housing-edge p-5 flex flex-col items-center gap-3 shadow-inner">
            <div className="w-20 h-1.5 rounded-full bg-gold/90" />
            <div className="w-16 h-16 rounded-[16px] bg-housing border-2 border-teal flex items-center justify-center text-teal-light">
              <CreditCard className="w-8 h-8" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-ink tracking-widest">
                TOUCHLESS BANKING UNIT
              </h1>
              <p className="font-sans text-xs text-text-muted mt-1 max-w-[260px] leading-relaxed">
                Replaces the physical unit. Play with your real board, dice, tokens, houses and cards.
              </p>
            </div>
            <div className="w-36 h-1.5 rounded-full bg-housing-shadow border-t border-housing-edge" />
          </div>
        </div>

        {/* Physical Device Keys */}
        <div className="space-y-2.5">
          {hasActiveGame && (
            <Key
              variant="primary"
              label="CONTINUE GAME"
              caption={`${players.length} players · leader ${formatMoney(leaderBalance)}`}
              onClick={onContinueGame}
              className="w-full min-h-[64px]"
            />
          )}

          <Key
            variant={hasActiveGame ? 'standard' : 'event'}
            label="NEW GAME"
            caption={`Set up ${MIN_PLAYERS}–${MAX_PLAYERS} players`}
            onClick={onStartNewGame}
            className="w-full min-h-[60px]"
          />

          <Key
            variant="dark"
            label="SETTINGS & UNIT INFO"
            caption="Sound · Haptics · Rules"
            onClick={() => setIsSettingsOpen(true)}
            className="w-full"
            compact
          />
        </div>
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </DeviceShell>
  );
};
