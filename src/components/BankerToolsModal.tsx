import React, { useState } from 'react';
import { ShieldAlert, X, DollarSign, Lock, Building, Check } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { boardData, formatMoney, CURRENCY_SYMBOL } from '../data/boardData';

interface BankerToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type BankerTab = 'balances' | 'jail' | 'properties';

export const BankerToolsModal: React.FC<BankerToolsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    players,
    properties,
    bankerSetBalance,
    bankerSetProperty,
    bankerToggleJail,
  } = useGameStore();

  const [hasConfirmedAccess, setHasConfirmedAccess] = useState(false);
  const [activeTab, setActiveTab] = useState<BankerTab>('balances');
  const [selectedPropNum, setSelectedPropNum] = useState<number>(1);

  if (!isOpen) return null;

  // Confirmation gate
  if (!hasConfirmedAccess) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
        <div className="w-full max-w-sm bg-slate-900 border-2 border-amber-500/50 rounded-2xl p-5 shadow-2xl relative text-slate-100 flex flex-col">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold font-display uppercase tracking-wider text-slate-100">
                Banker Tools Access
              </h2>
              <span className="text-[11px] text-amber-400 font-medium">
                Referee & Correction Mode
              </span>
            </div>
          </div>

          <div className="py-4 text-xs text-slate-300 space-y-2.5 leading-relaxed">
            <p>
              Banker Tools allow manual overrides to correct real-world card misplacements,
              incorrect taps, or referee disputes.
            </p>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-slate-400 text-[11px]">
              <div>• Adjust any player's bank balance</div>
              <div>• Set property owner or change rent level</div>
              <div>• Toggle Jail status for any player</div>
              <div className="text-teal-400 font-semibold pt-1">
                All banker actions are logged in History and can be undone.
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors touch-target"
            >
              Cancel
            </button>
            <button
              onClick={() => setHasConfirmedAccess(true)}
              className="flex-1 py-3 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded-xl transition-colors touch-target shadow-lg shadow-amber-950/40"
            >
              Enter Tools
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedProp = boardData.properties.find((p) => p.number === selectedPropNum);
  const selectedPropState = properties.find((p) => p.number === selectedPropNum);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl relative text-slate-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-100">
              Banker Tools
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

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1.5 pt-3 pb-2 border-b border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('balances')}
            className={`py-2 px-1 rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'balances'
                ? 'bg-monopoly-teal text-slate-950 font-bold'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Balances</span>
          </button>
          <button
            onClick={() => setActiveTab('jail')}
            className={`py-2 px-1 rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'jail'
                ? 'bg-monopoly-teal text-slate-950 font-bold'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Jail Status</span>
          </button>
          <button
            onClick={() => setActiveTab('properties')}
            className={`py-2 px-1 rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'properties'
                ? 'bg-monopoly-teal text-slate-950 font-bold'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>Deeds</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="py-3 overflow-y-auto flex-1 space-y-3">
          {/* TAB 1: BALANCES */}
          {activeTab === 'balances' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400">
                Adjust cash balances directly:
              </div>
              {players.map((player) => (
                <div
                  key={player.id}
                  className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: player.colour }}
                    />
                    <div>
                      <div className="font-bold text-sm text-slate-100">
                        {player.name}
                      </div>
                      <div className="font-lcd text-base font-bold text-teal-400">
                        {formatMoney(player.balance)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        bankerSetBalance(player.id, Math.max(0, player.balance - 100))
                      }
                      className="px-2 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900 border border-red-800 text-xs font-bold text-red-300 font-mono"
                    >
                      -100
                    </button>
                    <button
                      onClick={() =>
                        bankerSetBalance(player.id, Math.max(0, player.balance - 50))
                      }
                      className="px-2 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-800 text-xs font-bold text-red-300 font-mono"
                    >
                      -50
                    </button>
                    <button
                      onClick={() => bankerSetBalance(player.id, player.balance + 50)}
                      className="px-2 py-1.5 rounded-lg bg-teal-950/40 hover:bg-teal-900/60 border border-teal-800 text-xs font-bold text-teal-300 font-mono"
                    >
                      +50
                    </button>
                    <button
                      onClick={() => bankerSetBalance(player.id, player.balance + 100)}
                      className="px-2 py-1.5 rounded-lg bg-teal-950/60 hover:bg-teal-900 border border-teal-800 text-xs font-bold text-teal-300 font-mono"
                    >
                      +100
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: JAIL */}
          {activeTab === 'jail' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400">
                Toggle Jail status for any player:
              </div>
              {players.map((player) => (
                <div
                  key={player.id}
                  className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: player.colour }}
                    />
                    <div>
                      <div className="font-bold text-sm text-slate-100">
                        {player.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        Status:{' '}
                        <span
                          className={`font-semibold ${
                            player.inJail ? 'text-red-400' : 'text-emerald-400'
                          }`}
                        >
                          {player.inJail ? 'In Jail' : 'Free (Normal)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => bankerToggleJail(player.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                      player.inJail
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-red-600 hover:bg-red-500 text-white'
                    }`}
                  >
                    {player.inJail ? 'Release Free' : 'Send to Jail'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: PROPERTIES */}
          {activeTab === 'properties' && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase">
                  Select Property (1 to 22)
                </label>
                <select
                  value={selectedPropNum}
                  onChange={(e) => setSelectedPropNum(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-100 focus:outline-none focus:border-monopoly-teal"
                >
                  {boardData.properties.map((p) => (
                    <option key={p.number} value={p.number}>
                      #{p.number} - {p.name} ({p.group.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              {selectedProp && selectedPropState && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-100">
                        #{selectedProp.number} {selectedProp.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        Board Price: {CURRENCY_SYMBOL}{selectedProp.price}
                      </div>
                    </div>
                    <div className="text-xs font-mono font-bold px-2 py-1 rounded bg-slate-800 text-teal-400">
                      Level {selectedPropState.rentLevel}
                    </div>
                  </div>

                  {/* Owner Selector */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">
                      Assign Owner
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          bankerSetProperty(
                            selectedProp.number,
                            null,
                            selectedPropState.rentLevel
                          )
                        }
                        className={`p-2 rounded-lg text-xs font-semibold border flex items-center justify-between ${
                          selectedPropState.ownerId === null
                            ? 'bg-teal-950 border-monopoly-teal text-teal-200'
                            : 'bg-slate-800/40 border-slate-700 text-slate-400'
                        }`}
                      >
                        <span>The Bank (Unowned)</span>
                        {selectedPropState.ownerId === null && (
                          <Check className="w-3.5 h-3.5 text-teal-400" />
                        )}
                      </button>

                      {players.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            bankerSetProperty(
                              selectedProp.number,
                              p.id,
                              selectedPropState.rentLevel
                            )
                          }
                          className={`p-2 rounded-lg text-xs font-semibold border flex items-center justify-between ${
                            selectedPropState.ownerId === p.id
                              ? 'bg-slate-800 border-monopoly-teal text-slate-100'
                              : 'bg-slate-800/40 border-slate-700 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <div
                              className="w-2 h-2 rounded-full flex-shrink-0"
                              style={{ backgroundColor: p.colour }}
                            />
                            <span className="truncate">{p.name}</span>
                          </div>
                          {selectedPropState.ownerId === p.id && (
                            <Check className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rent Level Selector (1 to 5) */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">
                      Rent Level (1–5)
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() =>
                            bankerSetProperty(
                              selectedProp.number,
                              selectedPropState.ownerId,
                              lvl
                            )
                          }
                          className={`py-2 rounded-lg font-lcd text-sm font-bold border transition-colors ${
                            selectedPropState.rentLevel === lvl
                              ? 'bg-monopoly-teal text-slate-950 border-monopoly-teal'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                          }`}
                        >
                          L{lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors touch-target"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
