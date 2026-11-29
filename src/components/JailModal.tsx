import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { JAIL_FEE, formatMoney } from '../data/boardData';
import { canPayJailFee } from '../utils/rules';
import {
  Lock,
  X,
  Dices,
  CreditCard,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react';

interface JailModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlayerId?: string | null;
}

export const JailModal: React.FC<JailModalProps> = ({
  isOpen,
  onClose,
  initialPlayerId,
}) => {
  const { players, sendToJail, leaveJail } = useGameStore();
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(
    initialPlayerId || null
  );

  if (!isOpen) return null;

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId);

  const handleSendToJail = () => {
    if (!selectedPlayer) return;
    sendToJail(selectedPlayer.id);
    onClose();
  };

  const handlePayToLeave = () => {
    if (!selectedPlayer) return;
    leaveJail(selectedPlayer.id, 'pay');
    onClose();
  };

  const handleFreeDouble = () => {
    if (!selectedPlayer) return;
    leaveJail(selectedPlayer.id, 'free');
    onClose();
  };

  const handleReset = () => {
    setSelectedPlayerId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl relative text-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-red-950/80 to-slate-900 border-b border-red-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-display uppercase tracking-wider text-slate-100">
                Jail Actions
              </h2>
              <div className="text-[11px] text-red-300/80 font-mono">
                Bail • Sentences • Doubles
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-750 text-slate-400 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 text-xs">
          {!selectedPlayer ? (
            /* Step 1: Select Player */
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-300">
                Select a player:
              </div>

              <div className="space-y-2">
                {players.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => setSelectedPlayerId(player.id)}
                    className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-left transition-all active:scale-[0.98] flex items-center justify-between touch-target"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: player.colour }}
                      />
                      <div>
                        <div className="font-bold text-sm text-slate-100">
                          {player.name}
                        </div>
                        <div className="text-[11px] font-lcd text-teal-400">
                          {formatMoney(player.balance)}
                        </div>
                      </div>
                    </div>

                    <div>
                      {player.inJail ? (
                        <span className="bg-red-950/80 text-red-400 text-xs px-2 py-0.5 rounded font-mono font-bold border border-red-800">
                          IN JAIL
                        </span>
                      ) : (
                        <span className="bg-emerald-950/60 text-emerald-400 text-xs px-2 py-0.5 rounded font-mono font-medium border border-emerald-800">
                          FREE
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Step 2: Action for Selected Player */
            <div className="space-y-3.5 animate-fadeIn">
              {/* Selected Player Summary */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: selectedPlayer.colour }}
                  />
                  <div>
                    <div className="font-bold text-sm text-slate-100">
                      {selectedPlayer.name}
                    </div>
                    <div className="text-[11px] font-lcd text-teal-400">
                      Balance: {formatMoney(selectedPlayer.balance)}
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleReset}
                  className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change</span>
                </button>
              </div>

              {/* Status Message */}
              {selectedPlayer.inJail ? (
                <div className="p-2.5 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Currently in Jail:</strong> Cannot collect rent, advance rent levels, or bid in auctions.
                  </span>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                  Player is currently free on the board.
                </div>
              )}

              {/* Actions Based on Jail Status */}
              {!selectedPlayer.inJail ? (
                /* Player is NOT in jail -> Send to Jail */
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSendToJail}
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-950/40 touch-target active:scale-[0.98]"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Going to Jail</span>
                  </button>
                  <p className="text-[11px] text-slate-400 text-center font-mono">
                    Landed on Go to Jail, or rolled 3 doubles
                  </p>
                </div>
              ) : (
                /* Player IS in jail -> Leave Jail Options */
                <div className="space-y-2.5 pt-1">
                  {/* Option 1: Pay M100 to leave */}
                  {(() => {
                    const canAfford = canPayJailFee(selectedPlayer, JAIL_FEE);
                    return (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={handlePayToLeave}
                        className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-between transition-all touch-target active:scale-[0.98] ${
                          canAfford
                            ? 'bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 text-white shadow-lg shadow-teal-950/40'
                            : 'bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-teal-200" />
                          <span>Pay {formatMoney(JAIL_FEE)} to Leave</span>
                        </div>
                        <span className="font-mono text-xs opacity-90">
                          {canAfford ? 'Deducts balance' : 'Can\'t afford'}
                        </span>
                      </button>
                    );
                  })()}

                  {/* Option 2: Left free (rolled a double) */}
                  <button
                    type="button"
                    onClick={handleFreeDouble}
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold text-xs sm:text-sm flex items-center justify-between shadow-lg shadow-amber-950/40 touch-target active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-2">
                      <Dices className="w-4 h-4 text-amber-200" />
                      <span>Left Free (Rolled Double)</span>
                    </div>
                    <span className="font-mono text-xs opacity-90">
                      M0 fee
                    </span>
                  </button>

                  <p className="text-[11px] text-slate-400 text-center font-mono pt-1">
                    Players roll the physical dice; unit tracks bail & status
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium rounded-xl transition-colors touch-target text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
