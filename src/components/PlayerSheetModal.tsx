import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import {
  boardData,
  propertiesMap,
  colourGroupsMap,
  formatMoney,
} from '../data/boardData';
import { calculatePlayerWealth, calculateRent } from '../utils/rules';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import type { Player, PropertyData } from '../types/game';
import { LcdPanel } from './ui/LcdPanel';
import { Key } from './ui/Key';
import { DeedCard } from './ui/DeedCard';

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
  const { players, properties, rentCapRemaining } = useGameStore();
  const [selectedDeedNum, setSelectedDeedNum] = useState<number | null>(null);

  if (!player) return null;

  const livePlayer = players.find((p) => p.id === player.id) || player;
  const totalWealth = calculatePlayerWealth(livePlayer, properties, propertiesMap);
  const playerProperties = properties.filter((p) => p.ownerId === livePlayer.id);

  const groupedProps = boardData.colourGroups
    .map((group) => {
      const props = playerProperties
        .filter((ps) => {
          const data = propertiesMap.get(ps.number);
          return data?.group === group.id;
        })
        .map((ps) => ({
          state: ps,
          data: propertiesMap.get(ps.number) as PropertyData,
        }));
      return { group, props };
    })
    .filter((g) => g.props.length > 0);

  const selectedPropData = selectedDeedNum
    ? propertiesMap.get(selectedDeedNum)
    : undefined;
  const selectedPropState = selectedDeedNum
    ? properties.find((p) => p.number === selectedDeedNum)
    : undefined;
  const selectedGroup = selectedPropData
    ? colourGroupsMap.get(selectedPropData.group)
    : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm animate-fadeIn p-2 sm:p-4">
      <div className="w-full max-w-[396px] bg-housing border border-housing-edge rounded-[24px] p-4 shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.8)] text-ink max-h-[90vh] flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-3.5 h-3.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: livePlayer.colour }}
            />
            <span className="font-display text-sm font-bold tracking-wider truncate">
              {livePlayer.name} · BANK CARD
            </span>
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

        {/* LCD Wealth Readout */}
        <LcdPanel
          compact
          topLine={`CASH ${formatMoney(livePlayer.balance)} · ${
            livePlayer.inJail ? 'IN JAIL' : 'ACTIVE'
          }`}
          mainValue={formatMoney(totalWealth)}
          statusLine={`TOTAL WEALTH · ${playerProperties.length} DEEDS`}
        />

        {/* Selected Deed Inspection OR Properties List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 min-h-0 pr-0.5">
          {selectedPropData && selectedPropState && selectedGroup ? (
            <div className="space-y-2 animate-fadeIn">
              <DeedCard
                property={selectedPropData}
                group={selectedGroup}
                currentLevel={selectedPropState.rentLevel}
                isOwned
              />
              <Key
                variant="dark"
                compact
                label="BACK TO PORTFOLIO"
                onClick={() => setSelectedDeedNum(null)}
                className="w-full"
              />
            </div>
          ) : groupedProps.length === 0 ? (
            <div className="py-8 text-center font-sans text-xs text-text-muted bg-housing-raised rounded-[14px] border border-housing-edge">
              No properties owned yet.
            </div>
          ) : (
            groupedProps.map(({ group, props }) => (
              <div
                key={group.id}
                className="p-2.5 rounded-[14px] bg-housing-raised border border-housing-edge space-y-1.5"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: group.colour }}
                  />
                  <span className="font-display text-[11px] font-bold text-text-muted tracking-wider">
                    {group.name}
                  </span>
                </div>

                <div className="space-y-1">
                  {props.map(({ state, data }) => {
                    const currentRent = calculateRent(
                      data,
                      state.rentLevel,
                      rentCapRemaining
                    );
                    return (
                      <button
                        key={data.number}
                        type="button"
                        onClick={() => {
                          sound.keyClick();
                          haptics.keyClick();
                          setSelectedDeedNum(data.number);
                        }}
                        className="w-full p-2 rounded-[10px] bg-housing border border-housing-edge hover:border-teal-light flex items-center justify-between text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <span className="font-sans text-xs font-semibold text-ink truncate block">
                            #{data.number} {data.name}
                          </span>
                          <span className="font-sans text-[10px] text-text-muted">
                            Price {formatMoney(data.price)} · Level {state.rentLevel}
                          </span>
                        </div>

                        <div className="text-right flex-shrink-0 ml-2">
                          <div className="font-lcd text-[22px] leading-none text-plus">
                            {formatMoney(currentRent)}
                          </div>
                          <div className="font-display text-[9px] text-text-muted">
                            RENT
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

        {/* Quick Action Keys */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <Key
            variant="standard"
            compact
            label="+M200 GO"
            onClick={() => {
              onClose();
              onOpenGo();
            }}
          />
          <Key
            variant="standard"
            compact
            label="PAY"
            onClick={() => {
              onClose();
              onOpenPayCollect();
            }}
          />
          <Key
            variant="dark"
            compact
            label="JAIL"
            onClick={() => {
              onClose();
              onOpenJail?.(livePlayer.id);
            }}
          />
        </div>

        <Key variant="dark" compact label="DONE" onClick={onClose} className="w-full" />
      </div>
    </div>
  );
};
