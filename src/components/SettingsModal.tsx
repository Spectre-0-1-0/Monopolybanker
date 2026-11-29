import React, { useState } from 'react';
import { Volume2, VolumeX, Smartphone, RotateCcw, X, Info, ShieldAlert } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { BankerToolsModal } from './BankerToolsModal';
import {
  STARTING_BALANCE,
  CURRENCY_SYMBOL,
  formatMoney,
  boardData,
} from '../data/boardData';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl p-6 shadow-2xl relative text-slate-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-monopoly-teal animate-pulse" />
            <h2 className="text-xl font-bold tracking-wider font-display uppercase text-slate-100">
              Settings & Unit
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors touch-target flex items-center justify-center"
            aria-label="Close settings"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="py-4 space-y-5 overflow-y-auto flex-1">
          {/* Audio toggle */}
          <div className="flex items-center justify-between bg-slate-800/60 p-4 rounded-xl border border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-teal-500/10 text-monopoly-teal-light border border-teal-500/20">
                {settings.sound ? (
                  <Volume2 className="w-6 h-6" />
                ) : (
                  <VolumeX className="w-6 h-6 text-slate-500" />
                )}
              </div>
              <div>
                <div className="font-semibold text-slate-200">Sound Effects</div>
                <div className="text-xs text-slate-400">
                  Web Audio synthesised beeps and chimes
                </div>
              </div>
            </div>
            <button
              onClick={() => updateSettings({ sound: !settings.sound })}
              className={`w-14 h-8 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none ${
                settings.sound ? 'bg-monopoly-teal' : 'bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-6 h-6 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                  settings.sound ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Haptics toggle */}
          <div className="flex items-center justify-between bg-slate-800/60 p-4 rounded-xl border border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-yellow-500/10 text-monopoly-gold border border-yellow-500/20">
                <Smartphone
                  className={`w-6 h-6 ${
                    settings.haptics ? 'text-monopoly-gold' : 'text-slate-500'
                  }`}
                />
              </div>
              <div>
                <div className="font-semibold text-slate-200">Vibration / Haptics</div>
                <div className="text-xs text-slate-400">
                  Touch feedback for button presses & events
                </div>
              </div>
            </div>
            <button
              onClick={() => updateSettings({ haptics: !settings.haptics })}
              className={`w-14 h-8 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none ${
                settings.haptics ? 'bg-monopoly-teal' : 'bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-6 h-6 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                  settings.haptics ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Unit / Game specs info */}
          <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <Info className="w-4 h-4 text-monopoly-teal-light" />
              <span>Unit Specifications</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div className="text-slate-400">Edition:</div>
              <div className="text-slate-200 font-medium">India (Ultimate Banking)</div>
              <div className="text-slate-400">Starting Balance:</div>
              <div className="text-teal-400 font-mono font-bold">
                {formatMoney(STARTING_BALANCE)}
              </div>
              <div className="text-slate-400">Properties:</div>
              <div className="text-slate-200 font-medium">
                {boardData.properties.length} spaces
              </div>
              <div className="text-slate-400">Event Cards:</div>
              <div className="text-slate-200 font-medium">
                {boardData.eventCards.length} cards
              </div>
              <div className="text-slate-400">Currency Symbol:</div>
              <div className="text-yellow-400 font-bold">{CURRENCY_SYMBOL}</div>
            </div>
          </div>

          {/* Banker Tools Button (if in a game) */}
          {status === 'playing' && players.length > 0 && (
            <button
              onClick={() => setIsBankerToolsOpen(true)}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-amber-950/30 hover:bg-amber-900/40 border border-amber-500/40 text-amber-300 font-semibold text-xs transition-colors touch-target"
            >
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <div className="text-left">
                  <div className="text-slate-100 font-bold">Banker Tools</div>
                  <div className="text-[10px] text-amber-400/80">
                    Adjust balances, properties & jail
                  </div>
                </div>
              </div>
              <span className="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded font-mono font-bold">
                REFEREE
              </span>
            </button>
          )}

          {/* Reset Game button */}
          {status === 'playing' && players.length > 0 && (
            <button
              onClick={handleResetGame}
              className="w-full flex items-center justify-center gap-2 bg-red-950/40 hover:bg-red-900/50 text-red-400 border border-red-800/50 rounded-xl py-3.5 px-4 font-semibold text-sm transition-colors touch-target"
            >
              <RotateCcw className="w-4 h-4" />
              Reset & Abandon Current Game
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="w-full bg-slate-800 hover:bg-slate-700 text-white font-medium py-3 px-4 rounded-xl transition-colors touch-target"
          >
            Done
          </button>
        </div>
      </div>

      {/* Banker Tools Modal */}
      <BankerToolsModal
        isOpen={isBankerToolsOpen}
        onClose={() => setIsBankerToolsOpen(false)}
      />
    </div>
  );
};
