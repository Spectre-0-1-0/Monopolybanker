import React, { useState } from 'react';
import { ShieldAlert, X, Check } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { boardData, formatMoney, CURRENCY_SYMBOL } from '../data/boardData';
import { Key } from './ui/Key';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';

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

  if (!hasConfirmedAccess) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/90 backdrop-blur-sm animate-fadeIn">
        <div className="w-full max-w-[380px] bg-housing border-2 border-gold rounded-[24px] p-4 shadow-2xl text-ink flex flex-col gap-3">
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-housing-edge">
            <ShieldAlert className="w-5 h-5 text-gold" />
            <h2 className="font-display text-sm font-bold tracking-wider">
              BANKER TOOLS · CONFIRM
            </h2>
          </div>

          <div className="p-3 rounded-[14px] bg-housing-raised border border-housing-edge text-xs font-sans text-text-muted space-y-1.5">
            <p className="text-ink font-medium">
              Manual referee overrides for fixing mis-taps or real-card errors:
            </p>
            <div>• Adjust player balances</div>
            <div>• Reassign property owners or rent levels</div>
            <div>• Toggle Jail status</div>
            <div className="text-teal-light font-semibold pt-1">
              Every action is logged as manual & undoable.
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Key variant="dark" compact label="CANCEL" onClick={onClose} />
            <Key
              variant="event"
              compact
              label="ENTER TOOLS"
              onClick={() => setHasConfirmedAccess(true)}
            />
          </div>
        </div>
      </div>
    );
  }

  const selectedProp = boardData.properties.find((p) => p.number === selectedPropNum);
  const selectedPropState = properties.find((p) => p.number === selectedPropNum);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/90 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border border-housing-edge rounded-[24px] p-4 shadow-2xl text-ink flex flex-col max-h-[90vh] gap-3">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-housing-edge">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-gold" />
            <h2 className="font-display text-sm font-bold tracking-wider">
              BANKER TOOLS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-housing-raised border border-housing-edge text-text-muted hover:text-ink"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1.5">
          {(['balances', 'jail', 'properties'] as BankerTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                sound.keyClick();
                haptics.keyClick();
                setActiveTab(tab);
              }}
              className={`py-2 rounded-[10px] font-display text-[11px] font-bold tracking-wider transition-colors ${
                activeTab === tab
                  ? 'bg-teal text-teal-ink'
                  : 'bg-housing-raised border border-housing-edge text-text-muted'
              }`}
            >
              {tab === 'balances' ? 'CASH' : tab === 'jail' ? 'JAIL' : 'DEEDS'}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 space-y-2.5 pr-0.5 min-h-0">
          {activeTab === 'balances' &&
            players.map((player) => (
              <div
                key={player.id}
                className="p-3 rounded-[12px] bg-housing-raised border border-housing-edge flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: player.colour }}
                  />
                  <div className="min-w-0">
                    <div className="font-sans font-semibold text-xs text-ink truncate">
                      {player.name}
                    </div>
                    <div className="font-lcd text-2xl leading-none text-plus">
                      {formatMoney(player.balance)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  {[-100, -50, 50, 100].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => {
                        sound.keyClick();
                        haptics.keyClick();
                        bankerSetBalance(
                          player.id,
                          Math.max(0, player.balance + delta)
                        );
                      }}
                      className={`px-2 py-1.5 rounded-lg bg-housing border border-housing-edge font-lcd text-base leading-none ${
                        delta < 0 ? 'text-minus' : 'text-plus'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </button>
                  ))}
                </div>
              </div>
            ))}

          {activeTab === 'jail' &&
            players.map((player) => (
              <div
                key={player.id}
                className="p-3 rounded-[12px] bg-housing-raised border border-housing-edge flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: player.colour }}
                  />
                  <div>
                    <div className="font-sans font-semibold text-xs text-ink">
                      {player.name}
                    </div>
                    <div
                      className={`font-display text-[10px] font-bold ${
                        player.inJail ? 'text-minus' : 'text-plus'
                      }`}
                    >
                      {player.inJail ? 'IN JAIL' : 'FREE'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.keyClick();
                    haptics.keyClick();
                    bankerToggleJail(player.id);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-housing border border-housing-edge font-display text-[11px] font-bold text-ink hover:border-teal-light"
                >
                  TOGGLE
                </button>
              </div>
            ))}

          {activeTab === 'properties' && (
            <div className="space-y-2.5">
              <select
                value={selectedPropNum}
                onChange={(e) => setSelectedPropNum(Number(e.target.value))}
                className="w-full bg-housing-raised border border-housing-edge rounded-[12px] px-3 py-2.5 font-sans text-xs font-semibold text-ink focus:outline-none focus:border-teal-light"
              >
                {boardData.properties.map((p) => (
                  <option key={p.number} value={p.number}>
                    #{p.number} — {p.name} ({p.group.toUpperCase()})
                  </option>
                ))}
              </select>

              {selectedProp && selectedPropState && (
                <div className="p-3 rounded-[14px] bg-housing-raised border border-housing-edge space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-sans font-semibold text-ink">
                      #{selectedProp.number} {selectedProp.name} ({CURRENCY_SYMBOL}{selectedProp.price})
                    </span>
                    <span className="font-lcd text-xl leading-none text-teal-light">
                      LVL {selectedPropState.rentLevel}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        bankerSetProperty(
                          selectedProp.number,
                          null,
                          selectedPropState.rentLevel
                        )
                      }
                      className={`p-2 rounded-[10px] border flex items-center justify-between ${
                        selectedPropState.ownerId === null
                          ? 'bg-teal text-teal-ink border-teal-light font-bold'
                          : 'bg-housing border-housing-edge text-text-muted'
                      }`}
                    >
                      <span>Bank (Unowned)</span>
                      {selectedPropState.ownerId === null && <Check className="w-3.5 h-3.5" />}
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
                        className={`p-2 rounded-[10px] border flex items-center justify-between ${
                          selectedPropState.ownerId === p.id
                            ? 'bg-teal text-teal-ink border-teal-light font-bold'
                            : 'bg-housing border-housing-edge text-ink'
                        }`}
                      >
                        <span className="truncate">{p.name}</span>
                        {selectedPropState.ownerId === p.id && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>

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
                        className={`py-2 rounded-[10px] font-lcd text-xl leading-none border ${
                          selectedPropState.rentLevel === lvl
                            ? 'bg-gold text-teal-ink border-gold font-bold'
                            : 'bg-housing border-housing-edge text-text-muted'
                        }`}
                      >
                        L{lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <Key variant="dark" compact label="DONE" onClick={onClose} className="w-full" />
      </div>
    </div>
  );
};
