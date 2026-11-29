import React, { useState } from 'react';
import { Play, PlusCircle, Settings, CreditCard, Radio, ShieldCheck } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { SettingsModal } from '../components/SettingsModal';
import { MIN_PLAYERS, MAX_PLAYERS, formatMoney } from '../data/boardData';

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

  return (
    <div className="flex flex-col min-h-screen bg-slate-925 text-slate-100 w-full max-w-[390px] mx-auto px-4 py-4 sm:py-5 justify-between safe-top safe-bottom overflow-x-hidden">
      {/* Top Bar with Unit Indicator and Settings */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-teal-500/10 border border-monopoly-teal/30">
            <Radio className="w-4 h-4 text-monopoly-teal-light animate-pulse" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] tracking-widest text-monopoly-teal-light uppercase font-bold">
              Electronic Unit
            </span>
            <span className="text-xs text-slate-400 font-mono">READY • OFFLINE</span>
          </div>
        </div>

        <button
          onClick={() => setIsSettingsOpen(true)}
          className="p-3 text-slate-400 hover:text-white rounded-xl bg-slate-900/80 border border-slate-800 touch-target flex items-center justify-center transition-colors"
          aria-label="Settings"
        >
          <Settings className="w-6 h-6 text-slate-300" />
        </button>
      </div>

      {/* Hero Unit / Card Reader Display */}
      <div className="my-auto py-6 flex flex-col items-center text-center">
        {/* Unit simulated LCD / NFC Tap Area */}
        <div className="relative w-full max-w-[320px] aspect-[4/3] rounded-3xl bg-gradient-to-b from-slate-900 via-slate-850 to-slate-900 border-2 border-slate-700/80 p-5 shadow-2xl flex flex-col items-center justify-between mb-8">
          {/* Unit Top Gold Accent Plate */}
          <div className="w-24 h-1.5 rounded-full bg-gradient-to-r from-yellow-500 via-monopoly-gold to-yellow-600 shadow-gold-glow" />

          {/* LCD Digital Display Screen */}
          <div className="w-full lcd-screen rounded-2xl py-4 px-3 flex flex-col items-center justify-center text-center">
            <div className="text-[10px] font-mono tracking-widest text-teal-400/80 uppercase">
              Monopoly India Edition
            </div>
            <div className="font-lcd text-2xl font-bold text-teal-300 lcd-glow-teal tracking-wider mt-1">
              ULTIMATE BANK
            </div>
            <div className="text-xs font-mono text-slate-400 mt-1">
              {hasActiveGame
                ? `ACTIVE GAME • ${players.length} PLAYERS`
                : 'TAP NEW GAME TO START'}
            </div>
          </div>

          {/* Card Tap Target Visual */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-950/60 border border-monopoly-teal/40 text-monopoly-teal shadow-lcd">
              <CreditCard className="w-7 h-7 text-monopoly-teal-light" />
              <div className="absolute inset-0 rounded-2xl border border-teal-400/20 animate-ping pointer-events-none" />
            </div>
            <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
              Touchless Banking Unit
            </span>
          </div>

          {/* Bottom Card Reader Slot simulation */}
          <div className="w-40 h-1 bg-slate-950 rounded-full border-t border-slate-800" />
        </div>

        {/* Title & Description */}
        <h1 className="text-3xl font-black tracking-tight font-display text-white mb-2">
          MONOPOLY
        </h1>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-xs font-semibold text-monopoly-teal-light tracking-wide uppercase mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>India Edition Banking Unit</span>
        </div>
        <p className="text-sm text-slate-400 max-w-xs leading-relaxed">
          Replaces the physical card reader. Play with real dice, real tokens, and real board spaces.
        </p>
      </div>

      {/* Main Action Buttons */}
      <div className="space-y-3.5 w-full">
        {/* Continue Game Button (if active game exists) */}
        {hasActiveGame && (
          <button
            onClick={onContinueGame}
            className="w-full flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-500 hover:to-teal-600 text-white font-bold text-lg shadow-lg shadow-teal-950/50 border border-teal-400/30 transition-all touch-target active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-black/20 rounded-xl">
                <Play className="w-6 h-6 fill-white" />
              </div>
              <div className="text-left">
                <div className="leading-tight">Continue Game</div>
                <div className="text-xs font-normal text-teal-100/80">
                  {players.length} players • Leader: {formatMoney(Math.max(...players.map(p => p.balance)))}
                </div>
              </div>
            </div>
            <div className="font-lcd text-sm font-bold bg-teal-900/60 px-3 py-1 rounded-lg border border-teal-400/30">
              RESUME
            </div>
          </button>
        )}

        {/* New Game Button */}
        <button
          onClick={onStartNewGame}
          className={`w-full flex items-center justify-between p-4 rounded-2xl font-bold text-lg transition-all touch-target active:scale-[0.98] ${
            hasActiveGame
              ? 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700'
              : 'bg-gradient-to-r from-monopoly-gold to-yellow-500 hover:from-yellow-400 hover:to-yellow-500 text-slate-950 shadow-lg shadow-yellow-950/40 border border-yellow-300/40'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${hasActiveGame ? 'bg-slate-700/60' : 'bg-black/10'}`}>
              <PlusCircle className={`w-6 h-6 ${hasActiveGame ? 'text-monopoly-teal' : 'text-slate-950'}`} />
            </div>
            <div className="text-left">
              <div className="leading-tight">New Game</div>
              <div className={`text-xs font-normal ${hasActiveGame ? 'text-slate-400' : 'text-slate-900/80'}`}>
                {MIN_PLAYERS} to {MAX_PLAYERS} Players Setup
              </div>
            </div>
          </div>
          <div className={`text-xs font-bold px-3 py-1 rounded-lg ${
            hasActiveGame ? 'bg-slate-900 text-slate-400 border border-slate-800' : 'bg-black/10 text-slate-950'
          }`}>
            SETUP
          </div>
        </button>

        {/* Settings button on mobile */}
        <button
          onClick={() => setIsSettingsOpen(true)}
          className="w-full flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-slate-900/60 hover:bg-slate-800/80 text-slate-300 font-medium text-sm border border-slate-800/80 transition-colors touch-target"
        >
          <Settings className="w-4 h-4 text-slate-400" />
          <span>Settings & Unit Info</span>
        </button>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
};
