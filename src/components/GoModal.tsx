import React from 'react';
import { ArrowRightCircle, X, AlertTriangle } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { GO_SALARY, CURRENCY_SYMBOL, formatMoney } from '../data/boardData';

interface GoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoModal: React.FC<GoModalProps> = ({ isOpen, onClose }) => {
  const { players, creditGoSalary } = useGameStore();

  if (!isOpen) return null;

  const handleSelectPlayer = (playerId: string) => {
    creditGoSalary(playerId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-2xl p-5 shadow-2xl relative text-slate-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-yellow-500/10 text-monopoly-gold border border-yellow-500/20">
              <ArrowRightCircle className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold font-display uppercase tracking-wider text-slate-100">
              GO Space Salary
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="py-4 space-y-4 overflow-y-auto">
          {/* Amount Callout */}
          <div className="p-4 rounded-xl lcd-screen text-center flex flex-col items-center">
            <span className="text-[10px] font-mono tracking-widest text-yellow-400 uppercase font-semibold">
              Salary Amount
            </span>
            <span className="font-lcd text-4xl font-bold text-yellow-300 lcd-glow-gold my-1">
              +{CURRENCY_SYMBOL}{GO_SALARY}
            </span>
            <span className="text-xs text-slate-400">
              Credited directly to player's bank card
            </span>
          </div>

          {/* Rule Reminder per GAME_SPEC.md */}
          <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300/90 flex gap-2 items-start leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <span>
              Collect salary only when passing or landing on GO on a normal turn.
              <strong className="block text-amber-200 mt-0.5">
                NOT when moving due to Event cards, Location spaces, or going to Jail.
              </strong>
            </span>
          </div>

          {/* Player Selector */}
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
              Tap Player to Credit:
            </div>
            <div className="space-y-2">
              {players.map((player) => (
                <button
                  key={player.id}
                  onClick={() => handleSelectPlayer(player.id)}
                  className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700 hover:border-yellow-500/40 transition-all touch-target active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: player.colour }}
                    />
                    <span className="font-bold text-sm text-slate-100">
                      {player.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Current:</span>
                    <span className="font-lcd text-sm font-bold text-teal-400">
                      {formatMoney(player.balance)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition-colors touch-target"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
