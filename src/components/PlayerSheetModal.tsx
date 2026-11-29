import React, { useState } from 'react';
import {
  X,
  ArrowRightCircle,
  ArrowLeftRight,
  Coins,
  Shield,
  Lock,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { boardData, propertiesMap, formatMoney, CURRENCY_SYMBOL } from '../data/boardData';
import { calculatePlayerWealth, calculateRent } from '../utils/rules';
import { DeedSheetModal } from './DeedSheetModal';
import type { Player, PropertyData } from '../types/game';

interface PlayerSheetModalProps {
  player: Player | null;
  onClose: () => void;
  onOpenGo: () => void;
  onOpenPayCollect: () => void;
  onOpenJail?: (playerId: string) => void;
}

export const PlayerSheetModal: React.FC<PlayerSheetModalProps> = ({
  player,
  onClose,
  onOpenGo,
  onOpenPayCollect,
  onOpenJail,
}) => {
  const { properties, bankerToggleJail, rentCapRemaining } = useGameStore();
  const [selectedDeedNum, setSelectedDeedNum] = useState<number | null>(null);

  if (!player) return null;

  const playerProperties = properties.filter((p) => p.ownerId === player.id);
  const totalWealth = calculatePlayerWealth(player, properties, propertiesMap);

  // Group player properties by colour group
  const groupedProps = boardData.colourGroups
    .map((group) => {
      const propsInGroup = playerProperties
        .filter((pState) => group.properties.includes(pState.number))
        .map((pState) => ({
          state: pState,
          data: propertiesMap.get(pState.number) as PropertyData,
        }))
        .filter((p) => Boolean(p.data));

      return {
        group,
        props: propsInGroup,
      };
    })
    .filter((g) => g.props.length > 0);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm animate-fadeIn">
        <div className="w-full max-w-sm bg-slate-900 border-t sm:border border-slate-700/80 rounded-t-3xl sm:rounded-2xl shadow-2xl relative text-slate-100 max-h-[88vh] flex flex-col overflow-hidden">
          {/* Header Card */}
          <div className="p-4 border-b border-slate-800 bg-slate-950 relative">
            <div
              className="absolute top-0 left-0 right-0 h-1.5"
              style={{ backgroundColor: player.colour }}
            />

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-4 h-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: player.colour }}
                />
                <h3 className="text-lg font-bold text-slate-100 truncate">
                  {player.name}'s Bank Card
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Overview: Balance & Total Wealth */}
            <div className="grid grid-cols-2 gap-2 mt-3">
              {/* Cash Balance */}
              <div className="p-2.5 rounded-xl lcd-screen">
                <div className="text-[10px] font-mono tracking-wider text-slate-400 uppercase">
                  Cash Balance
                </div>
                <div className="font-lcd text-xl font-bold text-teal-400">
                  {formatMoney(player.balance)}
                </div>
              </div>

              {/* Total Wealth */}
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="flex items-center gap-1 text-[10px] font-mono tracking-wider text-slate-400 uppercase">
                  <Coins className="w-3 h-3 text-monopoly-gold" />
                  <span>Total Wealth</span>
                </div>
                <div className="font-lcd text-xl font-bold text-yellow-400">
                  {formatMoney(totalWealth)}
                </div>
              </div>
            </div>

            {/* Jail Status */}
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80 text-xs">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Shield className="w-3.5 h-3.5" />
                <span>Status:</span>
                <span
                  className={`font-semibold ${player.inJail ? 'text-red-400' : 'text-emerald-400'
                    }`}
                >
                  {player.inJail ? 'In Jail (No Rent Collected)' : 'Free'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => bankerToggleJail(player.id)}
                className="text-[10px] font-bold text-slate-400 hover:text-slate-200 underline"
              >
                Toggle
              </button>
            </div>
          </div>

          {/* Properties List Grouped by Colour */}
          <div className="p-4 overflow-y-auto flex-1 space-y-3 text-xs">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider px-0.5">
              <span>Title Deeds Owned ({playerProperties.length})</span>
              <span className="font-mono text-[10px] text-slate-500">
                Tap deed to inspect
              </span>
            </div>

            {groupedProps.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs">
                No properties owned yet.
              </div>
            ) : (
              groupedProps.map(({ group, props }) => (
                <div
                  key={group.id}
                  className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: group.colour }}
                    />
                    <span className="font-bold text-[11px] text-slate-300 uppercase tracking-wide">
                      {group.name}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {props.map(({ state, data }) => {
                      const rent = calculateRent(data, state.rentLevel, rentCapRemaining);

                      return (
                        <button
                          key={state.number}
                          type="button"
                          onClick={() => setSelectedDeedNum(state.number)}
                          className="w-full p-2 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 flex items-center justify-between text-left transition-colors"
                        >
                          <div>
                            <span className="font-bold text-slate-200">
                              #{data.number} {data.name}
                            </span>
                            <div className="text-[10px] text-slate-400 font-mono">
                              Price: {CURRENCY_SYMBOL}{data.price}
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="flex items-center gap-1 justify-end font-mono text-[10px] text-teal-400">
                              <span>L{state.rentLevel}</span>
                              <div className="flex gap-0.5">
                                {[1, 2, 3, 4, 5].map((pip) => (
                                  <div
                                    key={pip}
                                    className={`w-1 h-1 rounded-full ${pip <= state.rentLevel
                                        ? 'bg-monopoly-teal'
                                        : 'bg-slate-700'
                                      }`}
                                  />
                                ))}
                              </div>
                            </div>
                            <div className="text-[10px] font-lcd text-slate-300">
                              Rent {CURRENCY_SYMBOL}{rent}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Action Buttons */}
          <div className="p-3 bg-slate-950 border-t border-slate-800 space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGo();
                }}
                className="py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-750 border border-yellow-500/30 text-yellow-300 text-[11px] font-bold flex flex-col items-center justify-center gap-1 touch-target"
              >
                <ArrowRightCircle className="w-4 h-4" />
                <span>+M200 GO</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPayCollect();
                }}
                className="py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-750 border border-teal-500/30 text-teal-300 text-[11px] font-bold flex flex-col items-center justify-center gap-1 touch-target"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>Pay / Collect</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onOpenJail && player) {
                    onOpenJail(player.id);
                  } else {
                    bankerToggleJail(player.id);
                  }
                }}
                className="py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-750 border border-red-500/30 text-red-300 text-[11px] font-bold flex flex-col items-center justify-center gap-1 touch-target"
              >
                <Lock className="w-4 h-4" />
                <span>Jail Rules</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2 bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-medium touch-target"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      {/* Deed Sheet Modal if deed tapped */}
      <DeedSheetModal
        propertyNumber={selectedDeedNum}
        onClose={() => setSelectedDeedNum(null)}
      />
    </>
  );
};
