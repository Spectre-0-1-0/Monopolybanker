import React, { useState } from 'react';
import { Volume2, VolumeX, Smartphone, X, ShieldAlert, RotateCcw } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { BankerToolsModal } from './BankerToolsModal';
import { STARTING_BALANCE, CURRENCY_SYMBOL, formatMoney, boardData } from '../data/boardData';
import { Key } from './ui/Key';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateHome?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onNavigateHome,
}) => {
  const { settings, updateSettings, resetGame, status, players } = useGameStore();
  const [isBankerToolsOpen, setIsBankerToolsOpen] = useState(false);

  if (!isOpen) return null;

  const handleResetGame = () => {
    if (
      window.confirm(
        'Are you sure you want to end and reset the current game? All progress will be cleared.'
      )
    ) {
      resetGame();
      onClose();
      if (onNavigateHome) {
        onNavigateHome();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border border-housing-edge rounded-[24px] p-4 shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.8)] text-ink flex flex-col max-h-[90vh] gap-3">
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-housing-edge">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-led" />
            <h2 className="font-display text-sm font-bold tracking-wider">
              SETTINGS & UNIT
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-housing-raised border border-housing-edge text-text-muted hover:text-ink"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="space-y-2.5 overflow-y-auto flex-1 pr-0.5 text-xs">
          {/* Audio toggle */}
          <div className="flex items-center justify-between bg-housing-raised p-3 rounded-[14px] border border-housing-edge">
            <div className="flex items-center gap-2.5">
              {settings.sound ? (
                <Volume2 className="w-5 h-5 text-teal-light" />
              ) : (
                <VolumeX className="w-5 h-5 text-text-muted" />
              )}
              <div>
                <div className="font-sans font-semibold text-ink">Sound Effects</div>
                <div className="font-sans text-[11px] text-text-muted">
                  Retro Web Audio beeps
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                haptics.keyClick();
                updateSettings({ sound: !settings.sound });
              }}
              className={`w-12 h-7 flex items-center rounded-full p-1 transition-colors ${
                settings.sound ? 'bg-teal' : 'bg-housing border border-housing-edge'
              }`}
              aria-label="Toggle Sound"
            >
              <div
                className={`bg-key-cream w-5 h-5 rounded-full transform transition-transform ${
                  settings.sound ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Haptics toggle */}
          <div className="flex items-center justify-between bg-housing-raised p-3 rounded-[14px] border border-housing-edge">
            <div className="flex items-center gap-2.5">
              <Smartphone
                className={`w-5 h-5 ${
                  settings.haptics ? 'text-gold' : 'text-text-muted'
                }`}
              />
              <div>
                <div className="font-sans font-semibold text-ink">Haptics</div>
                <div className="font-sans text-[11px] text-text-muted">
                  10ms key press vibration
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.keyClick();
                updateSettings({ haptics: !settings.haptics });
              }}
              className={`w-12 h-7 flex items-center rounded-full p-1 transition-colors ${
                settings.haptics ? 'bg-teal' : 'bg-housing border border-housing-edge'
              }`}
              aria-label="Toggle Haptics"
            >
              <div
                className={`bg-key-cream w-5 h-5 rounded-full transform transition-transform ${
                  settings.haptics ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Unit Specs */}
          <div className="bg-housing-raised p-3 rounded-[14px] border border-housing-edge space-y-1.5">
            <div className="font-display text-[10px] font-bold text-text-muted tracking-wider">
              UNIT SPECIFICATIONS
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-sans text-xs">
              <span className="text-text-muted">Edition</span>
              <span className="text-ink font-medium text-right">India Edition</span>
              <span className="text-text-muted">Starting Balance</span>
              <span className="font-lcd text-lg leading-none text-plus text-right">
                {formatMoney(STARTING_BALANCE)}
              </span>
              <span className="text-text-muted">Properties / Events</span>
              <span className="text-ink font-medium text-right">
                {boardData.properties.length} / {boardData.eventCards.length} ({CURRENCY_SYMBOL})
              </span>
            </div>
          </div>

          {/* Banker Tools Button */}
          {status === 'playing' && players.length > 0 && (
            <button
              type="button"
              onClick={() => {
                sound.keyClick();
                haptics.keyClick();
                setIsBankerToolsOpen(true);
              }}
              className="w-full p-3 rounded-[14px] bg-gold-bg border border-gold flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-gold" />
                <div>
                  <div className="font-display text-xs font-bold text-gold-text">
                    BANKER TOOLS
                  </div>
                  <div className="font-sans text-[11px] text-gold-text/80">
                    Override balances, deeds & jail
                  </div>
                </div>
              </div>
              <span className="font-display text-[10px] font-bold text-gold">
                OPEN ›
              </span>
            </button>
          )}

          {/* Reset Game */}
          {status === 'playing' && players.length > 0 && (
            <button
              type="button"
              onClick={handleResetGame}
              className="w-full p-3 rounded-[14px] bg-housing-raised border border-minus/60 text-minus font-display text-xs font-bold flex items-center justify-center gap-2 hover:border-minus"
            >
              <RotateCcw className="w-4 h-4" />
              <span>RESET CURRENT GAME</span>
            </button>
          )}
        </div>

        <Key variant="dark" compact label="DONE" onClick={onClose} className="w-full" />
      </div>

      <BankerToolsModal
        isOpen={isBankerToolsOpen}
        onClose={() => setIsBankerToolsOpen(false)}
      />
    </div>
  );
};
