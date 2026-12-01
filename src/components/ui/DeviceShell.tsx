import React from 'react';
import { History as HistoryIcon, Settings } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { sound } from '../../utils/audio';
import { haptics } from '../../utils/haptics';

interface DeviceShellProps {
  children: React.ReactNode;
  contextLabel?: string;
  showPlayerPill?: boolean;
  onOpenSwitcher?: () => void;
  onOpenHistory?: () => void;
  onOpenSettings?: () => void;
  rightSlot?: React.ReactNode;
}

export const DeviceShell: React.FC<DeviceShellProps> = ({
  children,
  contextLabel,
  showPlayerPill = false,
  onOpenSwitcher,
  onOpenHistory,
  onOpenSettings,
  rightSlot,
}) => {
  const { players, activePlayerId } = useGameStore();
  const activePlayer =
    players.find((p) => p.id === activePlayerId) || players[0] || null;

  return (
    <div className="min-h-screen w-full bg-page flex flex-col items-center justify-center px-2 py-2 sm:py-4">
      <div className="w-full max-w-[412px] flex flex-col flex-1 max-h-[860px]">
        {/* 24px Top Strip */}
        <header className="h-[24px] px-2 mb-1.5 flex items-center justify-between gap-2">
          {/* Left: LED dot + BANKING UNIT */}
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="w-2 h-2 rounded-full bg-led flex-shrink-0 shadow-[0_0_6px_rgba(74,222,128,0.8)]"
              aria-hidden="true"
            />
            <span className="font-display text-[11px] font-bold tracking-[0.14em] text-text-muted uppercase truncate">
              BANKING UNIT
            </span>
          </div>

          {/* Right: Context / Active player pill / History & Settings */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {contextLabel && (
              <span className="font-display text-[10px] font-semibold tracking-[0.1em] text-text-muted uppercase">
                {contextLabel}
              </span>
            )}

            {showPlayerPill && activePlayer && (
              <button
                type="button"
                onClick={() => {
                  sound.keyClick();
                  haptics.keyClick();
                  onOpenSwitcher?.();
                }}
                className="h-[22px] px-2 rounded-full bg-housing-raised border border-housing-edge hover:border-teal-light flex items-center gap-1.5 transition-colors"
                title="Switch active player"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: activePlayer.colour }}
                />
                <span className="font-sans text-[11px] font-semibold text-ink max-w-[84px] truncate">
                  {activePlayer.name}
                </span>
              </button>
            )}

            {rightSlot}

            {onOpenHistory && (
              <button
                type="button"
                onClick={() => {
                  sound.keyClick();
                  haptics.keyClick();
                  onOpenHistory();
                }}
                className="w-[24px] h-[24px] rounded-md bg-housing-raised border border-housing-edge hover:border-teal-light flex items-center justify-center text-text-muted hover:text-ink transition-colors"
                aria-label="History"
                title="Transaction History"
              >
                <HistoryIcon className="w-3.5 h-3.5" />
              </button>
            )}

            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  sound.keyClick();
                  haptics.keyClick();
                  onOpenSettings();
                }}
                className="w-[24px] h-[24px] rounded-md bg-housing-raised border border-housing-edge hover:border-teal-light flex items-center justify-center text-text-muted hover:text-ink transition-colors"
                aria-label="Settings"
                title="Settings"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* Device Body */}
        <div className="flex-1 flex flex-col bg-housing border border-housing-edge rounded-[28px] p-[16px] shadow-[inset_0_2px_0_#2E343B,0_18px_40px_rgba(0,0,0,0.65)] min-w-0 overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
};
